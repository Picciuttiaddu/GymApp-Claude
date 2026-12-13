import React, { useState, useEffect } from 'react';
import { Exercise, DayName } from '../types';
import { EXERCISE_SUGGESTIONS } from '../constants';
import { ICONS } from '../constants/icons';
import { GoogleGenAI, Type } from '@google/genai';
import { useTranslation } from '../context/I18nContext';

interface ExerciseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: Exercise | null; // null for adding a new exercise
  dayName: DayName;
  onSave: (dayName: DayName, exercise: Exercise, oldId?: string) => void;
}

const ExerciseEditModal: React.FC<ExerciseEditModalProps> = ({ isOpen, onClose, exercise, dayName, onSave }) => {
  const { t } = useTranslation();
  const [formState, setFormState] = useState<Omit<Exercise, 'id' | 'variations' | 'displayName'>>({
    name: '',
    sets: 3,
    reps: '8-10',
    rest: '90s',
    focus: '',
    icon: ICONS.find(i => i.name === 'barbell')?.svg || '',
  });
  const [variations, setVariations] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [suggestedIcons, setSuggestedIcons] = useState<{name: string, svg: string}[]>([]);
  const [lastSearchedName, setLastSearchedName] = useState('');


  useEffect(() => {
    if (exercise) {
      setFormState({
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        rest: exercise.rest,
        focus: exercise.focus,
        icon: exercise.icon || ICONS.find(i => i.name === 'barbell')?.svg,
      });
      setVariations(exercise.variations || []);
      setLastSearchedName(exercise.name);
    } else {
      // Reset form for adding new exercise
      setFormState({
        name: '',
        sets: 3,
        reps: '8-10',
        rest: '90s',
        focus: '',
        icon: ICONS.find(i => i.name === 'barbell')?.svg || '',
      });
      setVariations([]);
      setLastSearchedName('');
    }
    setSearchError(null); 
    setSuggestedIcons([]);
  }, [exercise, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof typeof formState, value: string | number) => {
    setSearchError(null);
    setFormState(prev => ({ ...prev, [field]: value }));
  };
  
  const handleVariationChange = (index: number, value: string) => {
    const newVariations = [...variations];
    newVariations[index] = value;
    setVariations(newVariations);
  };

  const handleAddVariation = () => {
    setVariations([...variations, '']);
  };

  const handleRemoveVariation = (index: number) => {
    setVariations(variations.filter((_, i) => i !== index));
  };


  const handleSearchIcons = async (isAuto: boolean = false) => {
    const currentName = formState.name.trim();
    if (!currentName) {
        if (!isAuto) setSearchError(t('exerciseEditModal.errorEnterName'));
        return;
    }

    setIsSearching(true);
    setSearchError(null);
    if (!isAuto) setSuggestedIcons([]);
    setLastSearchedName(currentName);

    try {
        const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) {
            if (!isAuto) {
                setSearchError(t('exerciseEditModal.errorGeneration'));
                setSuggestedIcons(ICONS.slice(0, 16));
            }
            setIsSearching(false);
            return;
        }
        const ai = new GoogleGenAI({ apiKey });
        const promptText = t('exerciseEditModal.promptAI', { exerciseName: currentName });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: promptText }] },
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  keywords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  }
                }
              }
            }
        });

        const responseJson = JSON.parse(response.text || '{}');
        const keywords: string[] = (responseJson.keywords || []).map((kw: string) => kw.toLowerCase());

        if (keywords.length > 0) {
            if (isAuto) {
                const exactMatch = ICONS.find(icon => keywords.includes(icon.name.toLowerCase()));
                if (exactMatch) {
                    handleChange('icon', exactMatch.svg);
                } else {
                    const partialMatch = ICONS.find(icon => keywords.some(kw => icon.name.toLowerCase().includes(kw)));
                    if (partialMatch) {
                        handleChange('icon', partialMatch.svg);
                    }
                }
            } else {
                const foundIcons = ICONS.filter(icon => 
                    keywords.some(kw => icon.name.toLowerCase().includes(kw.toLowerCase()))
                );
                setSuggestedIcons(foundIcons.length > 0 ? foundIcons : ICONS.slice(0, 8)); // Fallback
            }
        } else if (!isAuto) {
            setSuggestedIcons(ICONS.slice(0, 8)); // Fallback for manual search
        }

    } catch (error) {
        console.error("Errore durante la ricerca di icone AI:", error);
        setSearchError(t('exerciseEditModal.errorGeneration'));
        if (!isAuto) setSuggestedIcons(ICONS.slice(0, 16));
    } finally {
        setIsSearching(false);
    }
  };

  const handleAutoIconSearch = () => {
      const currentName = formState.name.trim();
      if (currentName && currentName !== lastSearchedName) {
          handleSearchIcons(true);
      }
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Logic: Determine ID based on Name to preserve history if re-added later.
    // Normalized ID generation: lowercase, remove accents, replace spaces/symbols with _, trim _
    // This allows "Bench Press" to always map to "bench_press", recovering history if re-added.
    const generateIdFromName = (name: string) => {
        return name
            .toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Remove accents
            .trim()
            .replace(/[^a-z0-9]+/g, '_') // Replace non-alphanumeric chars with _
            .replace(/^_+|_+$/g, ''); // Trim leading/trailing _
    };

    let id = exercise?.id;
    const oldId = exercise?.id; // Keep track of the original ID for replacement logic

    // If creating new OR if name changed significantly
    if (!exercise || exercise.name.trim().toLowerCase() !== formState.name.trim().toLowerCase()) {
        const newId = generateIdFromName(formState.name);
        // Only use new ID if valid, otherwise fallback to timestamp
        if (newId.length > 0) {
            id = newId;
        } else {
            id = `ex_${Date.now()}`;
        }
    }
    
    const finalVariations = variations.filter(v => v.trim() !== '');

    const exerciseToSave: Exercise = {
        ...formState,
        id: id!, // id is ensured above
        variations: finalVariations,
        displayName: finalVariations.length > 0 
            ? `${formState.name} (${finalVariations.join(' o ')})` 
            : undefined,
    };
    
    onSave(dayName, exerciseToSave, oldId);
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl shadow-lg p-6 w-full max-w-md border border-gray-700 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-white transition"
          aria-label={t('common.close')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-xl font-bold text-teal-400 mb-4">
          {exercise ? t('exerciseEditModal.editTitle') : t('exerciseEditModal.addTitle')}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ex-name" className="text-xs text-gray-400 mb-1 block">{t('exerciseEditModal.name')}</label>
            <input
              id="ex-name"
              type="text"
              list="exercise-suggestions"
              value={formState.name}
              onChange={(e) => handleChange('name', e.target.value)}
              onBlur={handleAutoIconSearch}
              className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
              placeholder={t('exerciseEditModal.namePlaceholder')}
              required
            />
            <datalist id="exercise-suggestions">
                {EXERCISE_SUGGESTIONS.map(ex => <option key={ex} value={ex} />)}
            </datalist>
          </div>
          
          <div>
            <label className="text-xs text-gray-400 mb-2 block">{t('exerciseEditModal.icon')}</label>
            <div className="flex items-center space-x-4">
              <div 
                className="w-16 h-16 bg-blue-500 p-2 rounded-lg flex items-center justify-center text-white"
                dangerouslySetInnerHTML={{ __html: formState.icon || '' }}
              />
              <button
                type="button"
                onClick={() => handleSearchIcons(false)}
                disabled={isSearching}
                className="flex-grow text-sm text-white font-semibold px-4 py-3 rounded-md bg-teal-600 hover:bg-teal-500 transition disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSearching ? (
                   <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('exerciseEditModal.searching')}
                   </>
                ) : t('exerciseEditModal.searchWithAI')}
              </button>
            </div>
            {searchError && (
              <p className="text-xs text-red-400 mt-2 text-center">{searchError}</p>
            )}
            {suggestedIcons.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-gray-400 mb-2">{t('exerciseEditModal.suggestedResults')}</p>
                <div className="grid grid-cols-6 gap-2 bg-gray-900/50 p-2 rounded-lg max-h-32 overflow-y-auto no-pull-refresh">
                  {suggestedIcons.map(icon => (
                    <button
                      key={icon.name}
                      type="button"
                      onClick={() => handleChange('icon', icon.svg)}
                      className={`p-2 rounded-md transition text-white bg-blue-500 hover:bg-blue-400 ${formState.icon === icon.svg ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-900/50' : ''}`}
                      aria-label={t('exerciseEditModal.selectIcon', { icon: icon.name })}
                      dangerouslySetInnerHTML={{ __html: icon.svg }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label htmlFor="ex-sets" className="text-xs text-gray-400 mb-1 block">{t('exerciseEditModal.sets')}</label>
                <input
                  id="ex-sets"
                  type="number"
                  value={formState.sets}
                  onChange={(e) => handleChange('sets', parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                  required
                />
              </div>
               <div>
                <label htmlFor="ex-reps" className="text-xs text-gray-400 mb-1 block">{t('common.reps')}</label>
                <input
                  id="ex-reps"
                  type="text"
                  value={formState.reps}
                  onChange={(e) => handleChange('reps', e.target.value)}
                  className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                  placeholder={t('exerciseEditModal.repsPlaceholder')}
                  required
                />
              </div>
          </div>
           <div>
            <label htmlFor="ex-rest" className="text-xs text-gray-400 mb-1 block">{t('exerciseEditModal.rest')}</label>
            <input
              id="ex-rest"
              type="text"
              value={formState.rest}
              onChange={(e) => handleChange('rest', e.target.value)}
              className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
              placeholder={t('exerciseEditModal.restPlaceholder')}
              required
            />
          </div>
           <div>
            <label htmlFor="ex-focus" className="text-xs text-gray-400 mb-1 block">{t('exerciseEditModal.focus')}</label>
            <input
              id="ex-focus"
              type="text"
              value={formState.focus}
              onChange={(e) => handleChange('focus', e.target.value)}
              className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
            />
          </div>

          <div className="border-t border-gray-700 pt-4">
            <label className="text-xs text-gray-400 mb-2 block font-semibold">
              {t('exerciseEditModal.variationsTitle')}
              <span className="text-gray-500 font-normal ml-2">{t('exerciseEditModal.variationsOptional')}</span>
            </label>
            <div className="space-y-2 max-h-32 overflow-y-auto no-pull-refresh pr-2">
              {variations.map((variation, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={variation}
                    onChange={(e) => handleVariationChange(index, e.target.value)}
                    className="w-full bg-gray-900 text-white placeholder-gray-500 rounded-md p-2 border border-gray-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                    placeholder={t('exerciseEditModal.variationPlaceholder', { index: index + 1 })}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveVariation(index)}
                    className="p-2 bg-gray-700 hover:bg-red-600 text-gray-300 hover:text-white rounded-md transition flex-shrink-0"
                    aria-label={t('exerciseEditModal.removeVariationLabel', { index: index + 1 })}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddVariation}
              className="mt-3 w-full text-sm text-teal-400 hover:bg-gray-700 bg-gray-900/50 py-2 rounded-md transition font-semibold"
            >
              {t('exerciseEditModal.addVariation')}
            </button>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-gray-300 bg-gray-700 hover:bg-gray-600 transition font-semibold">
              {t('common.cancel')}
            </button>
            <button type="submit" className="px-4 py-2 rounded-md text-white bg-teal-600 hover:bg-teal-500 transition font-semibold">
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExerciseEditModal;
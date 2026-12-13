import React, { useState, useEffect } from 'react';
import { Exercise } from '../types';
import { useTranslation } from '../context/I18nContext';
import { GoogleGenAI, Type } from '@google/genai';

interface ExerciseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: Exercise | null;
  onDetailsFetched: (exercise: Exercise) => void;
}

const Loader: React.FC = () => (
    <div className="flex items-center justify-center p-8">
        <svg className="animate-spin h-8 w-8 text-teal-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    </div>
);

const ExerciseInfoModal: React.FC<ExerciseInfoModalProps> = ({ isOpen, onClose, exercise, onDetailsFetched }) => {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetails = async () => {
            if (!exercise) return;

            setIsLoading(true);
            setError(null);

            try {
                const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
                if (!apiKey) {
                    setError(t('exerciseInfoModal.error'));
                    setIsLoading(false);
                    return;
                }
                const ai = new GoogleGenAI({ apiKey });
                const promptText = t('exerciseInfoModal.promptAI', { exerciseName: exercise.name });
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: { parts: [{ text: promptText }] },
                    config: {
                        responseMimeType: 'application/json',
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                instructions: { type: Type.STRING, description: 'Step-by-step instructions for the exercise.' },
                                muscles: {
                                    type: Type.ARRAY,
                                    description: 'List of primary muscles targeted.',
                                    items: { type: Type.STRING }
                                }
                            }
                        }
                    }
                });
                
                const responseJson = JSON.parse(response.text || '{}');
                
                const updatedExercise: Exercise = {
                    ...exercise,
                    description: responseJson.instructions,
                    muscles: responseJson.muscles,
                };

                onDetailsFetched(updatedExercise);
            } catch (err) {
                console.error("Errore nel caricare i dettagli dell'esercizio:", err);
                setError(t('exerciseInfoModal.error'));
            } finally {
                setIsLoading(false);
            }
        };

        if (isOpen && exercise && !exercise.description) {
            fetchDetails();
        } else if (!isOpen) {
             setError(null);
        }
    }, [isOpen, exercise, onDetailsFetched, t]);
    
    if (!isOpen || !exercise) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4" onClick={onClose}>
            <div className="glass-panel rounded-2xl shadow-2xl p-6 w-full max-w-lg border border-white/10 relative flex flex-col" style={{ maxHeight: '90vh' }} onClick={(e) => e.stopPropagation()}>
                <div className="flex-shrink-0">
                    <button onClick={onClose} className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition" aria-label={t('common.close')}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    <div className="flex items-center gap-4 mb-4 pr-10">
                        {exercise.icon && <div className="w-14 h-14 bg-brand-accent/15 border border-brand-accent/30 p-2 rounded-xl flex items-center justify-center text-brand-accent flex-shrink-0" dangerouslySetInnerHTML={{ __html: exercise.icon }} />}
                        <div>
                            <h2 className="text-xl font-black text-white">{exercise.name}</h2>
                            <p className="text-sm text-gray-400">{t('exerciseInfoModal.title')}</p>
                        </div>
                    </div>
                     <hr className="border-white/10 mb-4"/>
                </div>

                <div className="flex-grow overflow-y-auto pr-2 space-y-4 no-pull-refresh">
                    {isLoading && <Loader />}
                    {error && <p className="text-center text-red-400 text-sm py-4">{error}</p>}
                    {!isLoading && !error && (
                        <>
                            <div>
                                <h3 className="font-bold text-white mb-2">{t('exerciseInfoModal.instructions')}</h3>
                                <p className="text-gray-300 whitespace-pre-wrap text-sm leading-relaxed">{exercise.description}</p>
                            </div>
                             <div>
                                <h3 className="font-bold text-white mb-2">{t('exerciseInfoModal.muscles')}</h3>
                                <div className="flex flex-wrap gap-2">
                                    {exercise.muscles?.map(muscle => (
                                        <span key={muscle} className="bg-brand-accent/15 border border-brand-accent/30 text-brand-accent text-xs font-bold px-3 py-1 rounded-full">
                                            {muscle}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                 <div className="flex justify-between items-center pt-4 mt-4 border-t border-white/10 flex-shrink-0">
                     <p className="text-xs text-gray-500 italic">{t('exerciseInfoModal.generatedByAI')}</p>
                    <button onClick={onClose} className="px-5 py-2.5 min-h-[44px] rounded-xl text-white bg-brand-surface border border-white/10 hover:bg-white/10 transition font-semibold">
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExerciseInfoModal;
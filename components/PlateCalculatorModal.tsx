import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from '../context/I18nContext';

interface PlateCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialWeight: number;
}

const AVAILABLE_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

const PLATE_COLORS: Record<number, string> = {
  25: 'bg-red-600 border-red-800',
  20: 'bg-blue-600 border-blue-800',
  15: 'bg-yellow-500 border-yellow-700',
  10: 'bg-green-600 border-green-800',
  5: 'bg-gray-100 text-black border-gray-300',
  2.5: 'bg-gray-800 border-gray-600',
  1.25: 'bg-gray-400 text-black border-gray-500'
};

const PLATE_HEIGHTS: Record<number, string> = {
  25: 'h-24',
  20: 'h-24',
  15: 'h-20',
  10: 'h-16',
  5: 'h-12',
  2.5: 'h-10',
  1.25: 'h-8'
};

const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({ isOpen, onClose, initialWeight }) => {
  const { t } = useTranslation();
  const [targetWeight, setTargetWeight] = useState<string>('');
  const [barWeight, setBarWeight] = useState<number>(20);

  useEffect(() => {
    if (isOpen) {
      setTargetWeight(initialWeight > 0 ? String(initialWeight) : '');
    }
  }, [isOpen, initialWeight]);

  const calculation = useMemo(() => {
    const normalized = targetWeight.replace(',', '.');
    const weight = parseFloat(normalized);
    if (isNaN(weight) || weight <= barWeight) return null;

    const weightPerSide = (weight - barWeight) / 2;
    let remaining = weightPerSide;
    const plates: number[] = [];

    for (const plate of AVAILABLE_PLATES) {
      while (remaining >= plate) {
        plates.push(plate);
        remaining -= plate;
        // Fix floating point precision issues
        remaining = Math.round(remaining * 1000) / 1000;
      }
    }

    return {
      weightPerSide,
      plates,
      remainder: remaining
    };
  }, [targetWeight, barWeight]);

  if (!isOpen) return null;

  const parsedWeight = parseFloat(targetWeight.replace(',', '.'));

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel rounded-2xl shadow-2xl p-6 w-full max-w-md border border-white/10 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition"
          aria-label={t('common.close')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-xl font-black text-white mb-6 flex items-center gap-2.5 pr-10">
            <span className="p-2 rounded-xl bg-brand-accent/15 text-brand-accent">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
            </span>
            {t('plateCalculator.title')}
        </h2>

        <div className="space-y-4 mb-6">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-gray-400 mb-1.5 block font-bold uppercase tracking-wider">{t('plateCalculator.targetWeight')}</label>
                    <div className="relative">
                        <input
                            type="text"
                            inputMode="decimal"
                            value={targetWeight}
                            onChange={(e) => setTargetWeight(e.target.value.replace(',', '.'))}
                            className="w-full bg-brand-surface text-white text-lg font-bold tabular-nums rounded-xl p-3 pr-9 border border-white/10 focus:outline-none focus:border-brand-accent transition text-center"
                            placeholder="0"
                            autoFocus
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs font-bold">kg</span>
                    </div>
                </div>
                <div>
                    <label className="text-xs text-gray-400 mb-1.5 block font-bold uppercase tracking-wider">{t('plateCalculator.barWeight')}</label>
                    <select
                        value={barWeight}
                        onChange={(e) => setBarWeight(Number(e.target.value))}
                        className="w-full bg-brand-surface text-white text-lg font-bold tabular-nums rounded-xl p-3 border border-white/10 focus:outline-none focus:border-brand-accent transition text-center appearance-none"
                    >
                        <option value={20}>20 kg</option>
                        <option value={15}>15 kg</option>
                        <option value={10}>10 kg</option>
                    </select>
                </div>
            </div>
        </div>

        {calculation ? (
            <div className="bg-brand-surface/70 rounded-xl p-4 border border-white/10">
                <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2.5">
                    <span className="text-gray-400 text-sm">{t('plateCalculator.perSide')}</span>
                    <span className="text-xl font-black text-white tabular-nums">{calculation.weightPerSide} <span className="text-sm font-normal text-gray-400">kg</span></span>
                </div>

                {/* Visual Representation */}
                <div className="h-32 flex items-center justify-center relative mb-6">
                    {/* Barbell Sleeve */}
                    <div className="h-4 w-full bg-gray-600 absolute z-0 rounded-full"></div>
                    
                    <div className="flex items-center gap-1 z-10">
                        {/* Plates */}
                        {calculation.plates.length > 0 ? (
                            calculation.plates.map((plate, idx) => (
                                <div 
                                    key={idx} 
                                    className={`w-4 sm:w-6 border-2 rounded-sm flex items-center justify-center ${PLATE_COLORS[plate]} ${PLATE_HEIGHTS[plate]}`}
                                    title={`${plate}kg`}
                                >
                                    <span className="text-[8px] sm:text-[10px] font-bold -rotate-90 whitespace-nowrap tabular-nums">{plate}</span>
                                </div>
                            ))
                        ) : (
                             <span className="text-gray-400 text-sm bg-brand-surface px-2.5 py-1 rounded-lg">{t('plateCalculator.emptyBar')}</span>
                        )}
                        {/* Collar */}
                        {calculation.plates.length > 0 && <div className="w-4 h-8 bg-gray-400 border border-gray-600 rounded-sm"></div>}
                    </div>
                </div>

                {/* Text List */}
                {calculation.plates.length > 0 && (
                     <div className="flex flex-wrap gap-2 justify-center">
                        {Object.entries(
                            calculation.plates.reduce((acc, curr) => {
                                acc[curr] = (acc[curr] || 0) + 1;
                                return acc;
                            }, {} as Record<number, number>)
                        )
                        .sort((a, b) => Number(b[0]) - Number(a[0]))
                        .map(([plate, count]) => (
                            <span key={plate} className="bg-brand-surface text-white px-2.5 py-1 rounded-lg text-sm font-mono tabular-nums border border-white/10">
                                {count}x <span className="font-bold text-brand-accent">{plate}</span>
                            </span>
                        ))}
                    </div>
                )}
                 {calculation.remainder > 0 && (
                     <div className="mt-3 text-center text-xs text-amber-400 tabular-nums">
                         {t('plateCalculator.remainder', { weight: Math.round(calculation.remainder * 2 * 100) / 100 })}
                     </div>
                 )}
            </div>
        ) : (
            <div className="text-center text-gray-400 py-8 text-sm">
                {!isNaN(parsedWeight) && parsedWeight <= barWeight
                    ? t('plateCalculator.tooLight') 
                    : t('plateCalculator.enterWeight')}
            </div>
        )}
      </div>
    </div>
  );
};

export default PlateCalculatorModal;

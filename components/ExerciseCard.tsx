
import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { Exercise, SetLog, ExerciseLog } from '../types';
import { useTranslation } from '../context/I18nContext';

const ChartModal = lazy(() => import('./ChartModal'));
const PlateCalculatorModal = lazy(() => import('./PlateCalculatorModal'));

interface ExerciseCardProps {
  exercise: Exercise;
  isDeload?: boolean;
  exerciseLog?: ExerciseLog;
  onSetChange: (exerciseId: string, setIndex: number, field: 'reps' | 'weight', value: string) => void;
  onAddSet: (exerciseId: string) => void;
  onRemoveSet: (exerciseId: string, setIndex: number) => void; // Aggiornato per indice
  onVariationChange: (exerciseId: string, variation: string) => void;
  onRpeChange: (exerciseId: string, rpe: string) => void;
  onExerciseNotesChange: (exerciseId: string, notes: string) => void;
  historicalData: { date: number; sets: SetLog[]; selectedVariation?: string }[];
  lastPerformance: SetLog[] | null;
  lastPerformanceDayName?: string;
  lastPerformanceDate?: number;
  onCopyPreviousSets?: (exerciseId: string, previousSets: SetLog[]) => void;
  onToggleSetCompleted?: (exerciseId: string, setIndex: number) => void;
  activeRestTimer: { exerciseId: string; endTime: number } | null;
  onStartRestTimer: (exerciseId: string, durationSeconds: number) => void;
  onStopRestTimer: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onShowInfo: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const useCountdown = (endTime: number | null) => {
    const [remaining, setRemaining] = useState(0);
    useEffect(() => {
        if (!endTime) { setRemaining(0); return; }
        const calc = () => setRemaining(Math.max(0, Math.round((endTime - Date.now()) / 1000)));
        calc();
        const interval = setInterval(calc, 1000);
        return () => clearInterval(interval);
    }, [endTime]);
    return remaining;
};

const getIntensityChip = (focus: string | undefined, isDeload: boolean) => {
  if (isDeload) return { label: 'SCARICO · NO CEDIMENTO', cls: 'bg-sky-500/10 text-sky-300 border-sky-500/30' };
  const m = (focus || '').match(/(\d(?:-\d)?)\s*rip\.?\s*di\s*riserva/i);
  if (m) return { label: `RIR ${m[1]}`, cls: 'bg-brand-accent/10 text-brand-accent border-brand-accent/30' };
  if (/cedimento/i.test(focus || '')) return { label: 'CEDIMENTO', cls: 'bg-red-500/10 text-red-400 border-red-500/30' };
  return null;
};

const ExerciseCard: React.FC<ExerciseCardProps> = ({ 
  exercise, isDeload = false, exerciseLog, onSetChange, onAddSet, onRemoveSet, onVariationChange, onRpeChange, onExerciseNotesChange, historicalData, lastPerformance,
  lastPerformanceDayName, lastPerformanceDate, onCopyPreviousSets, onToggleSetCompleted,
  activeRestTimer, onStartRestTimer, onStopRestTimer, isExpanded, onToggleExpand, onShowInfo, onEdit, onDelete
}) => {
  const { t, locale } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [calculatorInitialWeight, setCalculatorInitialWeight] = useState(0);

  const selectedVariation = exerciseLog?.selectedVariation || (exercise.variations?.[0]);
  const sets = exerciseLog?.sets || [];
  const isRestTimerActive = activeRestTimer?.exerciseId === exercise.id;
  const countdown = useCountdown(isRestTimerActive ? activeRestTimer!.endTime : null);

  const filteredHistoricalData = useMemo(() => {
    if (!selectedVariation) return historicalData;
    return historicalData.filter(d => !d.selectedVariation || d.selectedVariation === selectedVariation);
  }, [historicalData, selectedVariation]);

  const lastVariationPerformance = useMemo(() => {
    if (filteredHistoricalData.length === 0) return lastPerformance;
    return filteredHistoricalData[filteredHistoricalData.length - 1].sets;
  }, [filteredHistoricalData, lastPerformance]);

  const previousCompletedSets = useMemo(() => {
    if (!lastVariationPerformance) return [];
    return lastVariationPerformance.filter(s => s && s.completed && (Number(String(s.weight).replace(',', '.')) > 0 || Number(s.reps) > 0));
  }, [lastVariationPerformance]);

  const targetPlanSets = isDeload ? Math.max(1, Math.ceil(exercise.sets / 2)) : exercise.sets;
  const setsCount = Math.max(targetPlanSets, sets.length);
  const completedSetsCount = sets.filter(s => s.completed).length;

  const formattedLastDate = lastPerformanceDate
    ? new Date(lastPerformanceDate).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
    : '';

  return (
    <>
      <div className={`glass-panel rounded-2xl mb-5 overflow-hidden transition-all duration-300 ${isExpanded ? 'ring-1 ring-brand-accent/30' : ''}`}>
        <div className="flex justify-between items-center p-4 sm:p-5 cursor-pointer gap-2" onClick={onToggleExpand}>
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                {exercise.icon && (
                  <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-brand-accent/5 p-2.5 rounded-2xl flex items-center justify-center text-brand-accent border border-white/5 shadow-inner" dangerouslySetInnerHTML={{ __html: exercise.icon }} />
                )}
                <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-display font-bold text-white tracking-tight truncate">{exercise.name}</h3>
                    <div className="flex items-center gap-2 sm:gap-3 mt-1 flex-wrap">
                      <p className="text-[10px] font-display font-bold uppercase tracking-widest text-gray-500 tabular-nums">
                        <span className="text-brand-accent">{completedSetsCount}</span> / {setsCount} {t('exerciseCard.setsUnit')} · <span className="text-gray-300 font-mono">{targetPlanSets}×{exercise.reps}</span>
                      </p>
                      {(() => { const c = getIntensityChip(exercise.focus, isDeload); return c ? <span className={`px-2 py-0.5 rounded-md border text-[9px] font-mono font-bold tracking-wider ${c.cls}`}>{c.label}</span> : null; })()}
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={(e) => { e.stopPropagation(); onShowInfo(); }} 
                          aria-label={t('exerciseCard.showInfo', { exerciseName: exercise.name })}
                          className="p-2 rounded-lg bg-white/5 border border-white/5 text-gray-400 hover:text-brand-accent hover:bg-brand-accent/10 transition-all"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setIsModalOpen(true); }} 
                          aria-label={t('exerciseCard.showHistory', { exerciseName: exercise.name })}
                          className="p-2 rounded-lg bg-white/5 border border-white/5 text-gray-400 hover:text-brand-accent hover:bg-brand-accent/10 transition-all"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                          </svg>
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); onEdit(); }} 
                          aria-label={t('exerciseCard.swapExercise', { exerciseName: exercise.name })}
                          className="p-2 rounded-lg bg-white/5 border border-white/5 text-gray-400 hover:text-brand-accent hover:bg-brand-accent/10 transition-all"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDelete(); }} 
                          aria-label={t('common.delete')}
                          className="p-2 rounded-lg bg-white/5 border border-white/5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </div>
                </div>
            </div>
            <div className="flex items-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-gray-600 transition-transform duration-300 ${isExpanded ? 'rotate-180 text-brand-accent' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </div>
        </div>
        
        <div className={`transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[3000px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="px-4 sm:px-5 pb-6 border-t border-white/5">
                {exercise.focus && (
                    <div className="mt-4 mb-4 px-3 py-2 rounded-xl bg-brand-accent/5 border border-brand-accent/15 text-[11px] font-mono text-gray-200 leading-snug">
                        <span className="text-brand-accent font-bold uppercase text-[10px] mr-1.5">{t('exerciseCard.planNotes')}</span>
                        <span>{exercise.focus}</span>
                    </div>
                )}
                {exercise.variations && exercise.variations.length > 0 && (
                    <div className="mt-4 mb-5">
                        <div className="flex flex-wrap gap-2">
                            {exercise.variations.map(variation => (
                                <button
                                    key={variation}
                                    onClick={() => onVariationChange(exercise.id, variation)}
                                    className={`px-4 py-2 min-h-[40px] text-[10px] font-display font-bold uppercase tracking-widest rounded-xl border transition-all ${
                                        selectedVariation === variation 
                                        ? 'bg-brand-accent text-black border-brand-accent shadow-lg' 
                                        : 'bg-white/[0.03] text-gray-400 border-white/5 hover:border-white/20'
                                    }`}
                                >
                                    {variation}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 mt-4">
                    <div className="p-3 bg-white/[0.02] rounded-xl border border-white/5 flex flex-col h-auto min-h-[5rem]">
                        <div className="flex items-center justify-between gap-1 mb-1.5 flex-wrap">
                            <p className="text-[9px] text-gray-500 font-display font-bold uppercase tracking-widest flex items-center gap-1">
                                <span>{t('exerciseCard.lastTime')}</span>
                                {(lastPerformanceDayName || formattedLastDate) && (
                                    <span className="text-brand-accent font-mono font-bold">
                                        ({[lastPerformanceDayName, formattedLastDate].filter(Boolean).join(' · ')})
                                    </span>
                                )}
                            </p>
                            {previousCompletedSets.length > 0 && onCopyPreviousSets && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onCopyPreviousSets(exercise.id, previousCompletedSets);
                                    }}
                                    className="text-[10px] font-mono font-bold text-brand-accent hover:text-white bg-brand-accent/10 hover:bg-brand-accent/25 px-2.5 py-1 rounded-lg transition-all border border-brand-accent/20 flex items-center gap-1 active:scale-95 cursor-pointer shadow-sm"
                                >
                                    <span>⚡ {t('exerciseCard.copySets')}</span>
                                </button>
                            )}
                        </div>
                        <div className="text-[11px] text-white font-mono leading-relaxed flex flex-wrap gap-x-1.5 gap-y-1 tabular-nums">
                          {previousCompletedSets.length > 0 ? 
                            previousCompletedSets.map((s, idx, arr) => (
                                <span key={idx} className="bg-white/5 px-1.5 py-0.5 rounded text-gray-200">
                                    <strong className="text-white">{String(s.weight).replace(',', '.')}kg</strong> × {s.reps}
                                    {idx < arr.length - 1 && <span className="text-gray-600 ml-1.5">|</span>}
                                </span>
                            ))
                            : <span className="text-gray-500">{t('exerciseCard.noData')}</span>}
                        </div>
                    </div>

                    <div 
                        className="p-3 bg-white/[0.02] rounded-xl border border-white/5 flex flex-col gap-2 min-h-[5rem] h-auto relative z-10"
                        onTouchStart={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center gap-2">
                            <p className="text-[9px] text-gray-500 font-display font-bold uppercase tracking-widest shrink-0">{t('exerciseCard.exerciseNotes.title')}</p>
                            <div className="flex items-center gap-1.5">
                                <label htmlFor={`rpe-${exercise.id}`} className="text-[9px] font-mono uppercase text-gray-400">RPE</label>
                                <input
                                    id={`rpe-${exercise.id}`}
                                    type="text"
                                    inputMode="decimal"
                                    value={exerciseLog?.rpe ?? ''}
                                    onChange={(e) => onRpeChange(exercise.id, e.target.value.replace(',', '.'))}
                                    placeholder="8.5"
                                    aria-label={t('exerciseCard.rpe.title')}
                                    className="w-12 h-7 bg-black/40 border border-white/10 focus:border-brand-accent rounded-lg text-center text-xs font-mono font-bold text-brand-accent placeholder:text-gray-600 focus:outline-none tabular-nums"
                                />
                            </div>
                        </div>
                        <textarea
                          value={exerciseLog?.exerciseNotes || ''}
                          onChange={(e) => onExerciseNotesChange(exercise.id, e.target.value)}
                          placeholder={t('exerciseCard.exerciseNotes.placeholder')}
                          className="w-full h-full bg-transparent text-white text-[11px] font-bold border-none p-0 focus:ring-0 resize-none min-h-[2rem] pointer-events-auto placeholder:text-gray-600"
                          rows={2}
                          onFocus={(e) => e.stopPropagation()}
                          style={{ touchAction: 'manipulation' }}
                        />
                    </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="grid grid-cols-[2.25rem_1fr_1fr_2.25rem_2.25rem] gap-2 px-2 text-[9px] font-display font-bold uppercase text-gray-500 tracking-widest">
                    <div className="text-center">Set</div>
                    <div className="text-center">Rep</div>
                    <div className="text-center">Kg</div>
                    <div></div>
                    <div></div>
                  </div>
                  {Array.from({ length: setsCount }, (_, i) => i).map((idx) => {
                    const prevSet = previousCompletedSets[idx] || (previousCompletedSets.length > 0 ? previousCompletedSets[previousCompletedSets.length - 1] : undefined);
                    const placeholderReps = prevSet?.reps ? String(prevSet.reps) : '-';
                    const placeholderWeight = prevSet?.weight ? String(prevSet.weight).replace(',', '.') : '-';

                    return (
                      <div key={idx} className={`grid grid-cols-[2.25rem_1fr_1fr_2.25rem_2.25rem] items-center gap-2 p-1.5 rounded-xl transition-all ${sets[idx]?.completed ? 'bg-brand-accent/5 border border-brand-accent/20' : 'bg-white/[0.02] border border-white/5'}`}>
                        <button
                          type="button"
                          onClick={() => { if (!onToggleSetCompleted) return; const wasDone = !!sets[idx]?.completed; onToggleSetCompleted(exercise.id, idx); if (!wasDone && idx < setsCount - 1) onStartRestTimer(exercise.id, parseInt(exercise.rest) || 90); }}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-display font-bold text-xs mx-auto transition-all tabular-nums ${sets[idx]?.completed ? 'bg-brand-accent text-black font-black shadow-md shadow-brand-accent/20' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
                          title={sets[idx]?.completed ? "Completato" : "Segna completato"}
                        >
                          {idx + 1}
                        </button>
                        
                        <input 
                          type="text" 
                          inputMode="numeric" 
                          value={sets[idx]?.reps || ''} 
                          onChange={(e) => onSetChange(exercise.id, idx, 'reps', e.target.value)} 
                          className="w-full h-11 bg-transparent text-white text-center rounded-xl font-mono font-bold border-transparent focus:ring-0 text-sm placeholder:text-gray-600/70 tabular-nums" 
                          placeholder={placeholderReps} 
                          onTouchStart={(e) => e.stopPropagation()}
                        />
                        
                        <input 
                          type="text" 
                          inputMode="decimal" 
                          value={sets[idx]?.weight || ''} 
                          onChange={(e) => onSetChange(exercise.id, idx, 'weight', e.target.value)} 
                          className="w-full h-11 bg-transparent text-white text-center rounded-xl font-mono font-bold border-transparent focus:ring-0 text-sm placeholder:text-gray-600/70 tabular-nums" 
                          placeholder={placeholderWeight} 
                          onTouchStart={(e) => e.stopPropagation()}
                        />

                        <button 
                          onClick={() => { 
                            const currentWeightVal = (sets[idx]?.weight !== undefined && sets[idx]?.weight !== '') 
                              ? String(sets[idx]?.weight).replace(',', '.')
                              : (placeholderWeight !== '-' ? placeholderWeight : 0);
                            setCalculatorInitialWeight(Number(currentWeightVal) || 0); 
                            setIsCalculatorOpen(true); 
                          }} 
                          className="p-2 text-gray-500 hover:text-brand-accent transition-colors flex justify-center"
                          title={t('plateCalculator.title')}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        </button>

                        <button 
                          onClick={() => onRemoveSet(exercise.id, idx)} 
                          className="p-2 text-gray-600 hover:text-red-500 transition-colors flex justify-center"
                          title={t('exerciseCard.removeSet')}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                    {isRestTimerActive ? (<>
                        <button onClick={() => onStartRestTimer(exercise.id, Math.max(5, countdown - 15))} className="w-14 min-h-[52px] bg-white/[0.04] text-white border border-white/10 rounded-xl font-mono font-bold text-xs">-15</button>
                        <button onClick={() => onStartRestTimer(exercise.id, countdown + 15)} className="w-14 min-h-[52px] bg-white/[0.04] text-white border border-white/10 rounded-xl font-mono font-bold text-xs">+15</button>
                        <button onClick={onStopRestTimer} className="flex-1 py-4 min-h-[52px] bg-brand-accent text-black font-display font-bold uppercase tracking-widest rounded-xl shadow-lg animate-pulse flex flex-col items-center justify-center">
                            <span className="text-2xl font-mono leading-none tabular-nums">{Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</span>
                            <span className="text-[9px] uppercase mt-1">{t('timer.stopRest')}</span>
                        </button></>
                    ) : (
                        <button onClick={() => onStartRestTimer(exercise.id, parseInt(exercise.rest) || 90)} className="flex-1 py-4 min-h-[52px] bg-white/[0.03] hover:bg-white/[0.06] text-white font-display font-bold uppercase tracking-widest text-[10px] rounded-xl transition-colors border border-white/5">
                            {t('timer.startRest')} ({exercise.rest})
                        </button>
                    )}
                    <button onClick={() => onAddSet(exercise.id)} aria-label={t('exerciseCard.addSet')} className="w-16 min-h-[52px] bg-white/[0.03] text-brand-accent border border-white/5 rounded-xl flex items-center justify-center text-2xl font-light hover:bg-brand-accent/10 transition-colors">+</button>
                </div>
            </div>
        </div>
      </div>
      {isModalOpen && <Suspense fallback={null}><ChartModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} exerciseName={exercise.name} data={filteredHistoricalData} /></Suspense>}
      {isCalculatorOpen && <Suspense fallback={null}><PlateCalculatorModal isOpen={isCalculatorOpen} onClose={() => setIsCalculatorOpen(false)} initialWeight={calculatorInitialWeight} /></Suspense>}
    </>
  );
};

export default ExerciseCard;

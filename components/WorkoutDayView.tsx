
import useLocalStorage from '../hooks/useLocalStorage';
import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { WorkoutDayPlan, WorkoutLogEntry, SetLog, Exercise, ExerciseLog, DayName } from '../types';
import ExerciseCard from './ExerciseCard';
import { useTranslation } from '../context/I18nContext';
import { usePreventPullToRefresh } from '../hooks/usePreventPullToRefresh';
import { getExerciseHistoricalRecords, getLastPerformanceInfo } from '../exerciseUtils';

const ExerciseInfoModal = lazy(() => import('./ExerciseInfoModal'));
const ExerciseEditModal = lazy(() => import('./ExerciseEditModal'));

interface WorkoutDayViewProps {
  plan: WorkoutDayPlan;
  todaysExerciseLogs: { [exerciseId: string]: ExerciseLog };
  fullHistory: WorkoutLogEntry[];
  todaysNotes: string;
  todaysBodyWeight: number | string;
  elapsedTime: number;
  isWorkoutStarted: boolean;
  onSetChange: (exerciseId:string, setIndex: number, field: 'reps' | 'weight', value: string) => void;
  onAddSet: (exerciseId: string) => void;
  onRemoveSet: (exerciseId: string, setIndex: number) => void;
  onNotesChange: (notes: string) => void;
  onBodyWeightChange: (bodyWeight: string) => void;
  onRpeChange: (exerciseId: string, rpe: string) => void;
  onExerciseNotesChange: (exerciseId: string, notes: string) => void;
  onVariationChange: (exerciseId: string, variation: string) => void;
  onCompleteWorkout: (duration: number) => void;
  onGoBack: () => void;
  onStartWorkout: () => void;
  onUpdateExercise: (exercise: Exercise, oldId?: string) => void;
  onAddExercise: (exercise: Exercise) => void;
  onDeleteExercise: (exerciseId: string) => void;
  allWorkoutPlans?: WorkoutDayPlan[];
  currentWorkoutDate?: number;
  onCopyPreviousSets?: (exerciseId: string, previousSets: SetLog[]) => void;
  onToggleSetCompleted?: (exerciseId: string, setIndex: number) => void;
}

const formatTime = (totalSeconds: number): string => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const WorkoutHeader: React.FC<{ title: string, focus: string, elapsedTime: number, onGoBack: () => void }> = ({ title, focus, elapsedTime, onGoBack }) => {
    const { t } = useTranslation();
    return (
        <header className="glass-panel sticky top-0 z-50 p-4 layout-static">
            <div className="flex items-center justify-between gap-2">
                <button onClick={onGoBack} className="text-gray-400 hover:text-white p-2.5 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors" aria-label={t('common.close')}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div className="text-center min-w-0 flex-1">
                    <h1 className="text-lg sm:text-xl font-display font-bold text-white tracking-tight uppercase truncate">{title}</h1>
                    <p className="text-[10px] font-display font-bold uppercase tracking-widest text-brand-accent truncate">{focus}</p>
                </div>
                <div className="text-center w-20 shrink-0">
                    <div className="text-[9px] font-display font-bold uppercase tracking-widest text-gray-500">{t('timer.totalTime')}</div>
                    <div className="text-base sm:text-lg font-mono font-bold text-white tabular-nums">{formatTime(elapsedTime)}</div>
                </div>
            </div>
        </header>
    );
};

const WorkoutDayView: React.FC<WorkoutDayViewProps> = ({ 
    plan, 
    todaysExerciseLogs, 
    fullHistory, 
    todaysNotes, 
    todaysBodyWeight,
    elapsedTime,
    isWorkoutStarted,
    onSetChange, 
    onAddSet, 
    onRemoveSet, 
    onNotesChange,
    onBodyWeightChange,
    onRpeChange,
    onExerciseNotesChange,
    onVariationChange,
    onCompleteWorkout, 
    onGoBack,
    onStartWorkout,
    onUpdateExercise,
    onAddExercise,
    onDeleteExercise,
    allWorkoutPlans,
    currentWorkoutDate,
    onCopyPreviousSets,
    onToggleSetCompleted
}) => {
  const { t, locale } = useTranslation();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showNotes, setShowNotes] = useState(false);
  const [isDeloadMode, setIsDeloadMode] = useLocalStorage<boolean>('deloadMode', false);
  const [isCompleteConfirmOpen, setIsCompleteConfirmOpen] = useState(false);
  const [activeRestTimer, setActiveRestTimer] = useState<{ exerciseId: string; endTime: number } | null>(null);
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(new Set());
  const [infoModalExercise, setInfoModalExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const isInitialMount = useRef(true);
  const saveTimeoutRef = useRef<number | null>(null);
  const restTimerTimeoutRef = useRef<number | null>(null);
  
  // Ref per scroll trap
  const scrollRef = useRef<HTMLElement>(null);
  usePreventPullToRefresh(scrollRef);

  // Determine which exercise to expand by default when entering or switching workout day
  useEffect(() => {
    const firstUncompletedExercise = plan.exercises.find(ex => {
        const loggedSets = todaysExerciseLogs[ex.id]?.sets || [];
        const completedCount = loggedSets.filter(s => s.completed).length;
        const targetSets = isDeloadMode ? Math.max(1, Math.ceil(ex.sets / 2)) : ex.sets;
        const totalSets = Math.max(targetSets, loggedSets.length);
        return completedCount < totalSets;
    });
    
    if (firstUncompletedExercise) {
        setExpandedExercises(new Set([firstUncompletedExercise.id]));
    } else if (plan.exercises.length > 0) {
        setExpandedExercises(new Set([plan.exercises[0].id]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.dayName]);

  const playNotificationSound = useCallback(() => {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const audioContext = new AudioCtx();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // A5
    gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 1);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  }, []);

  const handleStartRestTimer = useCallback((exerciseId: string, durationSeconds: number) => {
      if (restTimerTimeoutRef.current) {
          clearTimeout(restTimerTimeoutRef.current);
      }
      const endTime = Date.now() + durationSeconds * 1000;
      setActiveRestTimer({ exerciseId, endTime });

      const timeoutId = window.setTimeout(() => {
          playNotificationSound();
      }, durationSeconds * 1000);
      restTimerTimeoutRef.current = timeoutId;
  }, [playNotificationSound]);

  const handleStopRestTimer = useCallback(() => {
      if (restTimerTimeoutRef.current) {
          clearTimeout(restTimerTimeoutRef.current);
      }
      setActiveRestTimer(null);
  }, []);
  
  const handleToggleExpand = useCallback((exerciseId: string) => {
    setExpandedExercises(prev => {
        const newSet = new Set(prev);
        if (newSet.has(exerciseId)) {
            newSet.delete(exerciseId);
        } else {
            newSet.add(exerciseId);
        }
        return newSet;
    });
  }, []);

  const handleShowInfo = (exercise: Exercise) => {
    setInfoModalExercise(exercise);
  };
  
  const handleDetailsFetched = (exerciseWithDetails: Exercise) => {
    onUpdateExercise(exerciseWithDetails);
    setInfoModalExercise(exerciseWithDetails);
  };

  const handleEditExercise = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setIsEditModalOpen(true);
  };

  const handleSaveEditedExercise = (dayName: DayName, updatedExercise: Exercise, oldId?: string) => {
    if (oldId || editingExercise) {
        onUpdateExercise(updatedExercise, oldId);
    } else {
        onAddExercise(updatedExercise);
    }
    setIsEditModalOpen(false);
    setEditingExercise(null);
  };


  const triggerSaveStatus = () => {
    if (saveTimeoutRef.current !== null) clearTimeout(saveTimeoutRef.current);
    setSaveStatus('saving');
    saveTimeoutRef.current = window.setTimeout(() => {
      setSaveStatus('saved');
      saveTimeoutRef.current = window.setTimeout(() => setSaveStatus('idle'), 1500);
    }, 500);
  };

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
    } else {
      triggerSaveStatus();
    }
  }, [todaysExerciseLogs, todaysNotes, todaysBodyWeight]);

  useEffect(() => {
    return () => {
        if (saveTimeoutRef.current !== null) clearTimeout(saveTimeoutRef.current);
        if (restTimerTimeoutRef.current !== null) clearTimeout(restTimerTimeoutRef.current);
    };
  }, []);

  const sessionSummary = React.useMemo(() => {
    let completedSets = 0;
    let totalVolume = 0;
    Object.values(todaysExerciseLogs || {}).forEach((exLog: ExerciseLog) => {
      (exLog?.sets || []).forEach(s => {
        if (s?.completed) {
          completedSets += 1;
          const r = Number(s.reps);
          const w = Number(String(s.weight).replace(',', '.'));
          if (!isNaN(r) && !isNaN(w) && r > 0 && w > 0) {
            totalVolume += r * w;
          }
        }
      });
    });
    return { completedSets, totalVolume: Math.round(totalVolume) };
  }, [todaysExerciseLogs]);

  return (
    <>
      <WorkoutHeader 
        title={plan.title}
        focus={plan.focus}
        elapsedTime={elapsedTime}
        onGoBack={onGoBack}
      />
      
      {/* 
          Main Scrollable Content.
          Applichiamo il Ref per il blocco del refresh
      */}
      <main className="px-4 md:px-6 layout-scrollable pb-28 pt-4" ref={scrollRef as React.RefObject<HTMLElement>}>
        {/* Settimana 4 Scarico / Deload Toggle */}
        <div className="mb-4 flex items-center justify-between gap-3 glass-panel p-3.5 rounded-2xl border border-white/10">
          <div className="min-w-0">
            <p className="text-xs font-display font-bold text-white uppercase tracking-wide">{t('workoutView.deloadToggle')}</p>
            {isDeloadMode && (
              <p className="text-[11px] font-mono text-brand-accent mt-0.5">{t('workoutView.deloadActive')}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsDeloadMode(prev => !prev)}
            role="switch"
            aria-checked={isDeloadMode}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${isDeloadMode ? 'bg-brand-accent' : 'bg-white/10'}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${isDeloadMode ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        {plan.exercises.map((exercise) => {
          // Unifichiamo i dati storici dell'esercizio anche da altri giorni della settimana (es. Martedì e Venerdì)
          const exerciseRecords = getExerciseHistoricalRecords(
            exercise,
            fullHistory,
            allWorkoutPlans || [plan],
            currentWorkoutDate ? { date: currentWorkoutDate, dayName: plan.dayName } : undefined
          );

          const historicalDataForChart = exerciseRecords.map(rec => ({
            date: rec.date,
            sets: rec.sets,
            selectedVariation: rec.selectedVariation,
          }));

          const lastPerformanceInfo = getLastPerformanceInfo(
            exerciseRecords,
            todaysExerciseLogs?.[exercise.id]?.selectedVariation
          );

          const lastPerformance = lastPerformanceInfo ? lastPerformanceInfo.sets : null;
          const lastPerformanceDayName = lastPerformanceInfo ? lastPerformanceInfo.dayName : undefined;
          const lastPerformanceDate = lastPerformanceInfo ? lastPerformanceInfo.date : undefined;

          return (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              isDeload={isDeloadMode}
              exerciseLog={todaysExerciseLogs?.[exercise.id]}
              onSetChange={onSetChange}
              onAddSet={onAddSet}
              onRemoveSet={onRemoveSet}
              onVariationChange={onVariationChange}
              onRpeChange={onRpeChange}
              onExerciseNotesChange={onExerciseNotesChange}
              historicalData={historicalDataForChart}
              lastPerformance={lastPerformance}
              lastPerformanceDayName={lastPerformanceDayName}
              lastPerformanceDate={lastPerformanceDate}
              onCopyPreviousSets={onCopyPreviousSets}
              onToggleSetCompleted={onToggleSetCompleted}
              activeRestTimer={activeRestTimer}
              onStartRestTimer={handleStartRestTimer}
              onStopRestTimer={handleStopRestTimer}
              isExpanded={expandedExercises.has(exercise.id)}
              onToggleExpand={() => handleToggleExpand(exercise.id)}
              onShowInfo={() => handleShowInfo(exercise)}
              onEdit={() => handleEditExercise(exercise)}
              onDelete={() => onDeleteExercise(exercise.id)}
            />
          );
        })}
      
        <div className="mt-6">
            <button 
                onClick={() => { setEditingExercise(null); setIsEditModalOpen(true); }}
                className="w-full py-4 min-h-[48px] border-2 border-dashed border-white/10 rounded-2xl text-gray-500 hover:text-brand-accent hover:border-brand-accent/50 hover:bg-brand-accent/5 transition-all flex items-center justify-center gap-2 font-display font-bold uppercase tracking-widest text-xs"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                {t('dashboard.startWorkout.addExercise')}
            </button>
        </div>

        <div className="mt-8">
            <h3 className="text-[10px] font-display font-bold uppercase tracking-widest text-gray-500 mb-3">{t('workoutView.bodyWeight.title')}</h3>
            <div className="relative">
                <input
                    type="text"
                    inputMode="decimal"
                    value={todaysBodyWeight}
                    onChange={(e) => onBodyWeightChange(e.target.value.replace(',', '.'))}
                    placeholder={t('workoutView.bodyWeight.placeholder')}
                    className="w-full bg-brand-card text-white placeholder-gray-600 rounded-xl p-4 border border-white/5 focus:ring-1 focus:ring-brand-accent focus:border-brand-accent/50 transition pl-4 font-display font-bold"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-display font-bold text-xs uppercase tracking-widest">kg</span>
            </div>
        </div>

        <div className="mt-8 mb-8">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="flex items-center justify-between w-full p-4 min-h-[48px] bg-brand-card rounded-xl border border-white/5 hover:bg-white/[0.02] transition"
            aria-expanded={showNotes}
          >
            <span className="flex items-center space-x-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" viewBox="0 0 20 20" fill="currentColor">
                <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
              </svg>
              <span className="font-display font-bold uppercase tracking-widest text-xs text-white">{t('workoutView.addNotes')}</span>
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-gray-500 transition-transform ${showNotes ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
          {showNotes && (
            <div className="mt-2">
              <textarea
                value={todaysNotes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder={t('workoutView.notesPlaceholder')}
                rows={4}
                className="w-full bg-brand-card text-white placeholder-gray-600 rounded-xl p-4 border border-white/5 focus:ring-1 focus:ring-brand-accent focus:border-brand-accent/50 transition font-display font-bold text-sm"
              />
            </div>
          )}
        </div>
      </main>

      <footer className="p-4 glass-panel border-t border-white/5 z-50 layout-static absolute bottom-0 left-0 right-0">
        <div className="text-center">
            {isWorkoutStarted ? (
                <button 
                    onClick={() => setIsCompleteConfirmOpen(true)}
                    className="w-full min-h-[48px] bg-brand-accent text-black font-display font-bold uppercase tracking-widest py-3.5 px-8 rounded-xl shadow-lg transition-transform transform active:scale-95"
                >
                    {t('workoutView.completeWorkout')}
                </button>
            ) : (
                <div className="flex flex-col items-center justify-center space-y-2">
                    <button 
                        onClick={onStartWorkout}
                        className="bg-brand-accent text-black font-display font-bold uppercase tracking-widest py-3.5 px-10 min-h-[48px] rounded-full shadow-lg text-base sm:text-lg transition-transform transform active:scale-95 flex items-center gap-3"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span>{t('workoutView.startWorkout')}</span>
                    </button>
                </div>
            )}
        </div>
      </footer>

      <div className={`fixed bottom-24 right-6 z-[60] transition-all duration-500 ${saveStatus !== 'idle' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'} pointer-events-none`}>
        <div className="bg-gray-800 border border-white/10 text-white text-sm rounded-xl shadow-lg px-4 py-2 flex items-center space-x-2">
          {saveStatus === 'saving' && (
            <>
               <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{t('workoutView.autoSave')}</span>
            </>
          )}
          {saveStatus === 'saved' && (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-accent" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>{t('workoutView.progressSaved')}</span>
            </>
          )}
        </div>
      </div>

      {isCompleteConfirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setIsCompleteConfirmOpen(false)}>
          <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-brand-accent/30 space-y-5" onClick={e => e.stopPropagation()}>
            <div>
              <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">{t('workoutView.completeWorkout')}</h3>
              <p className="text-xs text-gray-400 mt-1">{t('workoutView.confirmComplete')}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center bg-black/40 p-3 rounded-xl border border-white/10">
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">{t('timer.totalTime')}</p>
                <p className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">{formatTime(elapsedTime)}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">{t('workoutView.summarySets')}</p>
                <p className="text-sm font-mono font-bold text-brand-accent tabular-nums mt-0.5">{sessionSummary.completedSets}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase">{t('workoutView.summaryVolume')}</p>
                <p className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">{sessionSummary.totalVolume.toLocaleString(locale)} kg</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsCompleteConfirmOpen(false)}
                className="flex-1 py-3 min-h-[44px] rounded-xl bg-white/5 text-gray-300 font-display font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={() => { setIsCompleteConfirmOpen(false); onCompleteWorkout(elapsedTime); }}
                className="flex-1 py-3 min-h-[44px] rounded-xl bg-brand-accent text-black font-display font-black text-xs uppercase tracking-wider hover:bg-brand-accent transition"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
      
      <Suspense fallback={null}>
          <ExerciseInfoModal
            isOpen={!!infoModalExercise}
            onClose={() => setInfoModalExercise(null)}
            exercise={infoModalExercise}
            onDetailsFetched={handleDetailsFetched}
        />
      </Suspense>

      <Suspense fallback={null}>
          <ExerciseEditModal
            isOpen={isEditModalOpen}
            onClose={() => { setIsEditModalOpen(false); setEditingExercise(null); }}
            exercise={editingExercise}
            dayName={plan.dayName}
            onSave={handleSaveEditedExercise}
          />
      </Suspense>
    </>
  );
};

export default WorkoutDayView;

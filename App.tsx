
import React, { useState, useMemo, useEffect, lazy, Suspense, useRef } from 'react';
import { INITIAL_WORKOUT_PLAN, INITIAL_NUTRITIONAL_PLAN, INITIAL_WEEKLY_SCHEDULE, CURRENT_PLAN_VERSION } from './constants';
import { WorkoutDayPlan, WorkoutLogEntry, SetLog, DayName, Goal, DashboardSections, NutritionalPlanEntry, WeeklyScheduleEntry, ReminderSettings, Tab, Exercise, ExerciseLog } from './types';
import useLocalStorage from './hooks/useLocalStorage';
import Dashboard from './components/Dashboard';
import BottomNav from './components/BottomNav';
import { useTranslation } from './context/I18nContext';
import { generateFakeLogs } from './context/util/fakeData';
import Header from './components/Header';
import SplashScreen from './components/SplashScreen';
import { usePreventPullToRefresh } from './hooks/usePreventPullToRefresh';

const WorkoutDayView = lazy(() => import('./components/WorkoutDayView'));
const StatisticsView = lazy(() => import('./components/StatisticsView'));
const HistoryView = lazy(() => import('./components/HistoryView'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const NutritionView = lazy(() => import('./components/NutritionView'));
const ResetConfirmationModal = lazy(() => import('./components/ResetConfirmationModal'));

type AppState = 'tabs' | 'workout';

const Loader: React.FC<{ fullScreen?: boolean }> = ({ fullScreen = false }) => (
    <div className={fullScreen ? "h-full bg-black flex items-center justify-center" : "flex items-center justify-center p-12"}>
        <div className="relative w-12 h-12">
            <div className="absolute inset-0 border-4 border-brand-accent/20 rounded-full" />
            <div className="absolute inset-0 border-4 border-brand-accent rounded-full border-t-transparent animate-spin" />
        </div>
    </div>
);

const App: React.FC = () => {
  const { t } = useTranslation();
  const [showSplash, setShowSplash] = useState(true);
  const [appState, setAppState] = useLocalStorage<AppState>('appState', 'tabs');
  const [activeTab, setActiveTab] = useLocalStorage<Tab>('activeTab', 'home');
  const [activeDay, setActiveDay] = useLocalStorage<DayName>('activeDay', 'Lunedì');
  const [log, setLog] = useLocalStorage<WorkoutLogEntry[]>('workoutLog', []);
  const [workoutPlan, setWorkoutPlan] = useLocalStorage<WorkoutDayPlan[]>('workoutPlan', INITIAL_WORKOUT_PLAN);
  const [nutritionalPlan, setNutritionalPlan] = useLocalStorage<NutritionalPlanEntry[]>('nutritionalPlan', INITIAL_NUTRITIONAL_PLAN);
  const [weeklySchedule, setWeeklySchedule] = useLocalStorage<WeeklyScheduleEntry[]>('weeklySchedule', INITIAL_WEEKLY_SCHEDULE);
  const [planVersion, setPlanVersion] = useLocalStorage<string>('planVersion', '');
  const [goals, setGoals] = useLocalStorage<Goal[]>('userGoals', []);

  // Auto-sync new official Green Theory Upper/Lower 4-day plan when planVersion changes
  useEffect(() => {
    if (planVersion !== CURRENT_PLAN_VERSION) {
      setWorkoutPlan(INITIAL_WORKOUT_PLAN);
      setNutritionalPlan(INITIAL_NUTRITIONAL_PLAN);
      setWeeklySchedule(INITIAL_WEEKLY_SCHEDULE);
      if (!INITIAL_WORKOUT_PLAN.some(p => p.dayName === activeDay)) {
        setActiveDay('Lunedì');
      }
      setPlanVersion(CURRENT_PLAN_VERSION);
    }
  }, [planVersion, activeDay, setActiveDay, setWorkoutPlan, setNutritionalPlan, setWeeklySchedule, setPlanVersion]);

  const [reminders, setReminders] = useLocalStorage<ReminderSettings>('workoutReminders', {
    enabled: false,
    times: { 'Lunedì': '18:00', 'Martedì': '18:00', 'Venerdì': '18:00', 'Sabato': '09:00' }
  });
  const [dashboardSections, setDashboardSections] = useLocalStorage<DashboardSections>('dashboardSections', {
    stats: true, goals: true, startWorkout: true, history: true, progressChart: true, reminders: true,
  });
  const [dashboardTitle, setDashboardTitle] = useLocalStorage<string>('dashboardTitle', 'No Pain No Gain');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [editingNoteDate, setEditingNoteDate] = useState<number | null>(null);
  const [startTime, setStartTime] = useLocalStorage<number | null>('workoutStartTime', null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [pendingDeleteExId, setPendingDeleteExId] = useState<string | null>(null);
  const mainScrollRef = useRef<HTMLElement>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  usePreventPullToRefresh(mainScrollRef);

  const showToast = (msg: string, durationMs = 2800) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(''), durationMs);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const sanitizedLog = useMemo(() => {
    if (!Array.isArray(log)) return [];
    return log
      .filter(entry => entry && entry.date && !isNaN(Number(entry.date)))
      .map(entry => {
        const safeDate = Number(entry.date);
        let safeNotes = '';
        if (typeof entry.notes === 'string') safeNotes = entry.notes;
        else if (entry.notes) safeNotes = String(entry.notes);

        const sanitizedExercises: { [id: string]: ExerciseLog } = {};
        if (entry.exercises) {
          Object.entries(entry.exercises).forEach(([exId, exData]: [string, any]) => {
            let sets: SetLog[] = [];
            if (Array.isArray(exData)) sets = exData;
            else if (exData?.sets) sets = exData.sets;

            sanitizedExercises[exId] = {
              sets: sets.map(s => ({
                reps: s.reps === "" || s.reps === null ? "" : s.reps,
                weight: s.weight === "" || s.weight === null ? "" : String(s.weight).replace(',', '.'),
                completed: !!s.completed
              })),
              selectedVariation: exData?.selectedVariation || undefined,
              rpe: exData?.rpe || undefined,
              exerciseNotes: typeof exData?.exerciseNotes === 'string' ? exData.exerciseNotes : undefined
            };
          });
        }
        return { 
          ...entry, 
          date: safeDate, 
          notes: safeNotes, 
          exercises: sanitizedExercises,
          duration: Number(entry.duration) || 0,
          bodyWeight: entry.bodyWeight ? String(entry.bodyWeight).replace(',', '.') : ''
        };
      });
  }, [log]);

  const sanitizedWorkoutPlan = useMemo(() => {
    if (!Array.isArray(workoutPlan)) return INITIAL_WORKOUT_PLAN;
    return workoutPlan.map(day => ({
      ...day,
      exercises: Array.isArray(day.exercises) ? day.exercises.filter(ex => ex && ex.id) : []
    }));
  }, [workoutPlan]);

  const activePlan = useMemo(() => sanitizedWorkoutPlan.find(p => p.dayName === activeDay), [activeDay, sanitizedWorkoutPlan]);

  useEffect(() => {
    let timerInterval: number | null = null;
    if (startTime) {
      const update = () => setElapsedTime(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
      update();
      timerInterval = window.setInterval(update, 1000);
    } else setElapsedTime(0);
    return () => { if (timerInterval) clearInterval(timerInterval); };
  }, [startTime]);

  const todayTimestamp = new Date().setHours(0, 0, 0, 0);

  const currentWorkoutEntry = useMemo(() => 
    sanitizedLog.find(e => e.date === todayTimestamp && e.dayName === activeDay),
    [sanitizedLog, activeDay, todayTimestamp]
  );

  const todaysExerciseLogs = currentWorkoutEntry?.exercises || {};
  const todaysNotes = typeof currentWorkoutEntry?.notes === 'string' ? currentWorkoutEntry.notes : '';
  const todaysBodyWeight = currentWorkoutEntry?.bodyWeight || '';

  const updateTodaysEntry = (updater: (entry: WorkoutLogEntry) => WorkoutLogEntry) => {
    setLog(prev => {
      const idx = prev.findIndex(e => e.date === todayTimestamp && e.dayName === activeDay);
      if (idx === -1) {
        const fresh: WorkoutLogEntry = { date: todayTimestamp, dayName: activeDay, exercises: {}, notes: '' };
        return [...prev, updater(fresh)];
      }
      const existing = prev[idx];
      const cloned: WorkoutLogEntry = {
        ...existing,
        exercises: { ...(existing.exercises || {}) }
      };
      const updated = updater(cloned);
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  };

  const handleSetChange = (exerciseId: string, setIndex: number, field: 'reps' | 'weight', value: string) => {
    const normalizedValue = field === 'weight' ? value.replace(',', '.') : value;
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      const newSets = [...(exLog.sets || [])];
      while (newSets.length <= setIndex) newSets.push({ reps: '', weight: '', completed: false });
      const updatedSet = { ...newSets[setIndex], [field]: normalizedValue };
      const repsNum = Number(updatedSet.reps);
      const weightStr = String(updatedSet.weight).trim();
      const weightValid = weightStr !== '' && !isNaN(Number(weightStr));
      updatedSet.completed = !isNaN(repsNum) && repsNum > 0 && weightValid;
      newSets[setIndex] = updatedSet;
      entry.exercises[exerciseId] = { ...exLog, sets: newSets };
      return entry;
    });
  };

  const handleCopyPreviousSets = (exerciseId: string, previousSets: SetLog[]) => {
    if (!previousSets || previousSets.length === 0) return;
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      const filledSets = previousSets.map(s => {
        const w = String(s.weight ?? '').replace(',', '.');
        return {
          reps: s.reps,
          weight: w,
          completed: (s.reps !== '' && Number(s.reps) > 0) && (w !== '' && !isNaN(Number(w)))
        };
      });
      entry.exercises[exerciseId] = { ...exLog, sets: filledSets };
      return entry;
    });
    showToast(t('exerciseCard.copiedToast', { day: activeDay }) || `Carichi copiati per ${activeDay}!`, 2500);
  };

  const handleToggleSetCompleted = (exerciseId: string, setIndex: number) => {
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      const newSets = [...(exLog.sets || [])];
      while (newSets.length <= setIndex) newSets.push({ reps: '', weight: '', completed: false });
      newSets[setIndex] = { ...newSets[setIndex], completed: !newSets[setIndex].completed };
      entry.exercises[exerciseId] = { ...exLog, sets: newSets };
      return entry;
    });
  };

  const handleVariationChange = (exerciseId: string, variation: string) => {
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      entry.exercises[exerciseId] = { ...exLog, selectedVariation: variation };
      return entry;
    });
  };

  const handleAddSet = (exerciseId: string) => {
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      entry.exercises[exerciseId] = { ...exLog, sets: [...(exLog.sets || []), { reps: '', weight: '', completed: false }] };
      return entry;
    });
  };

  const handleRemoveSet = (exerciseId: string, setIndex: number) => {
    setLog(prev => {
      const idx = prev.findIndex(e => e.date === todayTimestamp && e.dayName === activeDay);
      if (idx === -1) return prev;
      const entry = prev[idx];
      const exLog = entry.exercises?.[exerciseId];
      if (!exLog) return prev;
      const sets = [...(exLog.sets || [])];
      sets.splice(setIndex, 1);
      const next = [...prev];
      next[idx] = {
        ...entry,
        exercises: {
          ...entry.exercises,
          [exerciseId]: { ...exLog, sets }
        }
      };
      return next;
    });
  };

  const handleNotesChange = (notes: string) => {
    updateTodaysEntry(entry => ({ ...entry, notes }));
  };

  const handleBodyWeightChange = (bodyWeight: string) => {
    updateTodaysEntry(entry => ({ ...entry, bodyWeight: bodyWeight.replace(',', '.') }));
  };

  const handleRpeChange = (exerciseId: string, rpe: string) => {
    const normalizedRpe = rpe.replace(',', '.');
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      entry.exercises[exerciseId] = { ...exLog, rpe: normalizedRpe };
      return entry;
    });
  };

  const handleExerciseNotesChange = (exerciseId: string, notes: string) => {
    updateTodaysEntry(entry => {
      const exLog = entry.exercises[exerciseId] || { sets: [] };
      entry.exercises[exerciseId] = { ...exLog, exerciseNotes: notes };
      return entry;
    });
  };

  const handleUpdateExercise = (ex: Exercise, oldId?: string) => {
    setWorkoutPlan(prev => prev.map(d => {
      if (d.dayName === activeDay) {
        return { ...d, exercises: d.exercises.map(e => (oldId ? e.id === oldId : e.id === ex.id) ? ex : e) };
      }
      return d;
    }));
  };

  const handleAddExercise = (ex: Exercise) => {
    setWorkoutPlan(prev => prev.map(d => {
      if (d.dayName === activeDay) {
        return { ...d, exercises: [...d.exercises, ex] };
      }
      return d;
    }));
  };

  const handleDeleteExercise = (exId: string) => {
    setPendingDeleteExId(exId);
  };

  const confirmDeleteExercise = () => {
    if (!pendingDeleteExId) return;
    setWorkoutPlan(prev => prev.map(d => {
      if (d.dayName === activeDay) {
        return { ...d, exercises: d.exercises.filter(e => e.id !== pendingDeleteExId) };
      }
      return d;
    }));
    setPendingDeleteExId(null);
  };

  const handleCompleteWorkout = (duration: number) => {
    const safeDuration = Math.max(0, Math.round(duration || 0));
    updateTodaysEntry(entry => ({
      ...entry,
      duration: (Number(entry.duration) || 0) + safeDuration
    }));
    setAppState('tabs');
    setStartTime(null);
    showToast(t('app.toastWorkoutSaved'), 3000);
  };

  if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;

  return (
    <div className="app-layout">
        {appState === 'workout' ? (
            activePlan ? (
                <Suspense fallback={<Loader fullScreen />}>
                    <WorkoutDayView
                        plan={activePlan}
                        todaysExerciseLogs={todaysExerciseLogs}
                        fullHistory={sanitizedLog}
                        todaysNotes={todaysNotes}
                        todaysBodyWeight={todaysBodyWeight}
                        elapsedTime={elapsedTime}
                        isWorkoutStarted={startTime !== null}
                        onSetChange={handleSetChange}
                        onAddSet={handleAddSet}
                        onRemoveSet={handleRemoveSet}
                        onNotesChange={handleNotesChange}
                        onBodyWeightChange={handleBodyWeightChange}
                        onRpeChange={handleRpeChange}
                        onExerciseNotesChange={handleExerciseNotesChange}
                        onVariationChange={handleVariationChange}
                        onCompleteWorkout={handleCompleteWorkout}
                        onGoBack={() => setAppState('tabs')}
                        onStartWorkout={() => setStartTime(Date.now())}
                        onUpdateExercise={handleUpdateExercise}
                        onAddExercise={handleAddExercise}
                        onDeleteExercise={handleDeleteExercise}
                        allWorkoutPlans={sanitizedWorkoutPlan}
                        currentWorkoutDate={todayTimestamp}
                        onCopyPreviousSets={handleCopyPreviousSets}
                        onToggleSetCompleted={handleToggleSetCompleted}
                    />
                </Suspense>
            ) : <div className="h-full flex items-center justify-center p-4"><button onClick={() => setAppState('tabs')} className="p-4 bg-gray-700 rounded">Torna alla Home</button></div>
        ) : (
            <>
                <div className="layout-static"><Header title={t(`bottomNav.${activeTab}`)} /></div>
                <main className="layout-scrollable" ref={mainScrollRef as any}>
                    <Suspense fallback={<Loader />}>
                        {activeTab === 'home' && (
                            <Dashboard
                                log={sanitizedLog}
                                workoutPlan={sanitizedWorkoutPlan}
                                dashboardTitle={dashboardTitle}
                                sections={dashboardSections}
                                goals={goals}
                                onUpdateGoals={setGoals}
                                onUpdateSections={setDashboardSections}
                                onStartWorkout={(day) => {setActiveDay(day); setAppState('workout');}}
                                onUpdatePlan={setWorkoutPlan}
                                onUpdateTitle={setDashboardTitle}
                                onShowToast={showToast}
                            />
                        )}
                        {activeTab === 'stats' && <StatisticsView log={sanitizedLog} workoutPlan={sanitizedWorkoutPlan} />}
                        {activeTab === 'nutrition' && <NutritionView nutritionalPlan={nutritionalPlan} onUpdatePlan={setNutritionalPlan} />}
                        {activeTab === 'history' && <HistoryView sortedLogs={[...sanitizedLog].sort((a,b) => b.date - a.date)} workoutPlan={sanitizedWorkoutPlan} editingNoteDate={editingNoteDate} setEditingNoteDate={setEditingNoteDate} onUpdateNotesForEntry={(d, n) => setLog(prev => prev.map(e => e.date === d ? {...e, notes: n} : e))} onDeleteLogEntry={(d) => setLog(prev => prev.filter(e => e.date !== d))} />}
                        {activeTab === 'settings' && <SettingsView goals={goals} reminders={reminders} sections={dashboardSections} workoutPlan={sanitizedWorkoutPlan} log={sanitizedLog} onUpdateGoals={setGoals} onUpdateReminders={setReminders} onUpdateSections={setDashboardSections} onGenerateFakeData={() => { setLog(generateFakeLogs(sanitizedWorkoutPlan)); showToast(t('settingsView.debug.generateSuccess')); }} onResetAllData={() => setIsResetConfirmOpen(true)} onShowToast={showToast} />}
                    </Suspense>
                    <footer className="text-center p-4 text-xs text-gray-500 pb-20"><p>{t('app.footer')}</p></footer>
                </main>
                <div className="layout-static"><BottomNav activeTab={activeTab} setActiveTab={setActiveTab} /></div>
            </>
        )}
        <div className={`fixed top-6 right-6 z-[70] transition-all duration-300 ${toastMessage ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'} pointer-events-none`}>
            {toastMessage && (
                <div className="glass-panel bg-brand-accent border-brand-accent text-black font-display font-black uppercase tracking-wider text-xs py-3.5 px-6 rounded-xl shadow-[0_0_30px_rgba(139, 225, 47,0.4)]">
                    {toastMessage}
                </div>
            )}
        </div>
        {pendingDeleteExId && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setPendingDeleteExId(null)}>
                <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-4" onClick={e => e.stopPropagation()}>
                    <h3 className="text-lg font-display font-bold text-white">{t('common.delete')}</h3>
                    <p className="text-sm text-gray-300">{t('dashboard.startWorkout.confirmDeleteExercise')}</p>
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setPendingDeleteExId(null)} className="flex-1 py-3 rounded-xl bg-white/5 text-gray-300 font-display font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition">{t('common.cancel')}</button>
                        <button onClick={confirmDeleteExercise} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-display font-bold text-xs uppercase tracking-wider hover:bg-red-500 transition">{t('common.delete')}</button>
                    </div>
                </div>
            </div>
        )}
        <Suspense fallback={null}><ResetConfirmationModal isOpen={isResetConfirmOpen} onClose={() => setIsResetConfirmOpen(false)} onConfirm={() => {localStorage.clear(); window.location.reload();}} /></Suspense>
    </div>
  );
};

export default App;

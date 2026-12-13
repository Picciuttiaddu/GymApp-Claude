
import React, { useState, useMemo, lazy, Suspense } from 'react';
import { WorkoutLogEntry, WorkoutDayPlan, DayName, DashboardSections, Goal } from '../types';
import { useTranslation } from '../context/I18nContext';
import { UPPER_LOWER_4DAYS_PLAN, PROFILE_INFO } from '../constants';
import MiniStats from './MiniStats';
import Goals from './Goals';
import DashboardLayoutModal from './DashboardLayoutModal';

const WeeklyProgressChart = lazy(() => import('./WeeklyProgressChart'));

interface DashboardProps {
    log: WorkoutLogEntry[];
    workoutPlan: WorkoutDayPlan[];
    dashboardTitle: string;
    sections: DashboardSections;
    goals: Goal[];
    onUpdateGoals: (updatedGoals: Goal[]) => void;
    onUpdateSections: React.Dispatch<React.SetStateAction<DashboardSections>>;
    onStartWorkout: (day: DayName) => void;
    onUpdatePlan: (newPlan: WorkoutDayPlan[]) => void;
    onUpdateTitle: (newTitle: string) => void;
    onShowToast?: (msg: string) => void;
}

const WorkoutCard: React.FC<{ 
    day: DayName, 
    title: string, 
    focus: string, 
    exerciseCount: number,
    theme: { bg: string; border: string; text: string; iconBg: string; },
    iconSvg: string | undefined,
    isNext: boolean; 
    nextText: string; 
    exercisesLabel: string;
    onStart: (day: DayName) => void 
}> = ({ day, title, focus, exerciseCount, theme, iconSvg, isNext, nextText, exercisesLabel, onStart }) => (
    <button 
        onClick={() => onStart(day)} 
        className={`relative glass-panel rounded-2xl p-0 text-left w-full overflow-hidden transition-all duration-300 transform active:scale-[0.98] flex flex-col group border ${isNext ? 'border-brand-accent/40 shadow-[0_0_20px_rgba(139, 225, 47,0.15)]' : 'border-white/5 hover:border-white/20'}`}
    >
        {/* Decorative background element */}
        <div className={`absolute top-0 right-0 w-36 h-36 ${theme.bg} opacity-[0.04] rounded-bl-full -mr-16 -mt-16 group-hover:opacity-[0.1] transition-opacity duration-500`} />
        
        <div className="flex items-center gap-4 p-5 md:p-6 relative z-10">
            <div className={`flex-shrink-0 w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center ${theme.bg} bg-opacity-15 text-white border border-white/10 shadow-inner group-hover:scale-105 transition-transform duration-300`}>
                {iconSvg ? (
                    <div 
                        className={`w-9 h-9 md:w-10 md:h-10 ${theme.text}`}
                        dangerouslySetInnerHTML={{ __html: iconSvg }}
                    />
                ) : (
                    <svg className={`w-8 h-8 ${theme.text}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 11H3V13H21V11Z M6 15H4V9H6V15Z M20 15H18V9H20V15Z M9 16H7V8H9V16Z M17 16H15V8H17V16Z"/></svg>
                )}
            </div>

            <div className="flex-grow min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className={`font-mono font-bold uppercase text-[10px] tracking-[0.25em] ${theme.text}`}>{day}</span>
                    {isNext && (
                        <span className="bg-brand-accent text-black text-[9px] font-display font-black uppercase tracking-widest px-2 py-0.5 rounded-md leading-none shadow-[0_0_10px_rgba(139, 225, 47,0.5)]">
                            {nextText}
                        </span>
                    )}
                    <span className="text-[10px] font-mono text-gray-400 tabular-nums ml-auto sm:ml-0">
                        · {exerciseCount} {exercisesLabel.toLowerCase()}
                    </span>
                </div>
                <h3 className="text-lg md:text-xl font-display font-black text-white leading-tight uppercase tracking-tight group-hover:text-brand-accent transition-colors truncate">{title}</h3>
                <p className="text-[11px] text-gray-400 font-mono tracking-wide mt-1 truncate">{focus}</p>
            </div>

            <div className="flex-shrink-0 text-white/20 group-hover:text-brand-accent group-hover:translate-x-1 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </div>
        </div>

        {/* Status bar at bottom */}
        <div className={`h-1 w-full ${isNext ? 'bg-brand-accent shadow-[0_0_10px_rgba(139, 225, 47,0.8)]' : 'bg-white/5'} transition-colors duration-500`} />
    </button>
);

const Dashboard: React.FC<DashboardProps> = ({ log, workoutPlan, dashboardTitle, sections, goals, onUpdateGoals, onUpdateSections, onStartWorkout, onUpdatePlan, onUpdateTitle, onShowToast }) => {
    const { t } = useTranslation();
    const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [tempTitle, setTempTitle] = useState(dashboardTitle);
    const [showGuidelines, setShowGuidelines] = useState(false);
    const [confirmingRestorePlan, setConfirmingRestorePlan] = useState(false);

    const dayOrder: Record<DayName, number> = { 'Lunedì': 1, 'Martedì': 2, 'Mercoledì': 3, 'Giovedì': 4, 'Venerdì': 5, 'Sabato': 6 };
    
    const sortedWorkoutPlan = useMemo(() => {
        return [...(Array.isArray(workoutPlan) ? workoutPlan : [])].sort((a, b) => dayOrder[a.dayName] - dayOrder[b.dayName]);
    }, [workoutPlan]);

    const getNextWorkout = (): DayName => {
        const scheduledDays = sortedWorkoutPlan.map(p => p.dayName);
        if (scheduledDays.length === 0) return 'Lunedì';
        
        const sortedLogs = [...(log || [])].sort((a, b) => b.date - a.date);
        if (sortedLogs.length === 0) return scheduledDays[0];

        const lastWorkout = sortedLogs[0];
        const lastIndex = scheduledDays.indexOf(lastWorkout.dayName);
        const nextIndex = (lastIndex + 1) % scheduledDays.length;
        return scheduledDays[nextIndex];
    };
    
    const nextWorkout = getNextWorkout();

    const handleTitleSave = () => {
        onUpdateTitle(tempTitle.trim() || 'No Pain No Gain');
        setIsEditingTitle(false);
    };

    const handleConfirmLoadOfficialPlan = () => {
        onUpdatePlan(UPPER_LOWER_4DAYS_PLAN);
        setConfirmingRestorePlan(false);
        onShowToast?.('Scheda Green Theory ripristinata!');
    };

    const workoutDayTheme: Record<DayName, { bg: string; border: string; text: string; iconBg: string; }> = {
        'Lunedì': { bg: "bg-brand-accent", border: "border-brand-accent", text: "text-brand-accent", iconBg: "bg-brand-accent/20" },
        'Martedì': { bg: "bg-yellow-500", border: "border-yellow-500", text: "text-yellow-500", iconBg: "bg-yellow-500/20" },
        'Mercoledì': { bg: "bg-blue-500", border: "border-blue-500", text: "text-blue-500", iconBg: "bg-blue-500/20" },
        'Giovedì': { bg: "bg-green-500", border: "border-green-500", text: "text-green-500", iconBg: "bg-green-500/20" },
        'Venerdì': { bg: "bg-purple-500", border: "border-purple-500", text: "text-purple-500", iconBg: "bg-purple-500/20" },
        'Sabato': { bg: "bg-pink-500", border: "border-pink-500", text: "text-pink-500", iconBg: "bg-pink-500/20" },
    };

    return (
        <div className="p-4 md:p-8 space-y-10 animate-fade-in pb-28 relative">
            {/* Background Grid Decoration */}
            <div className="fixed inset-0 pointer-events-none opacity-[0.02] z-0" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            {/* Top Dashboard Title Header */}
            <section className="flex flex-col gap-1 relative z-10">
                <div className="flex items-start justify-between gap-4">
                  {isEditingTitle ? (
                    <div className="flex items-center gap-2 flex-grow">
                        <input 
                            type="text" 
                            value={tempTitle} 
                            onChange={(e) => setTempTitle(e.target.value)}
                            onBlur={handleTitleSave}
                            onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                            className="bg-black/60 text-white text-3xl font-display font-black rounded-xl px-4 py-2 w-full border-2 border-brand-accent focus:outline-none shadow-[0_0_20px_rgba(139, 225, 47,0.2)]"
                            autoFocus
                        />
                    </div>
                  ) : (
                    <div className="flex-grow">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.25em] text-brand-accent">SCHEDA ATTIVA</span>
                        </div>
                        <h1 
                            onClick={() => { setTempTitle(dashboardTitle); setIsEditingTitle(true); }}
                            className="text-5xl md:text-6xl font-heading text-white uppercase tracking-tight leading-[0.9] cursor-pointer hover:text-brand-accent transition-colors"
                        >
                            {dashboardTitle}
                        </h1>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      if (isEditingTitle) handleTitleSave();
                      else { setTempTitle(dashboardTitle); setIsEditingTitle(true); }
                    }}
                    aria-label={t('dashboard.editTitle')}
                    className="w-12 h-12 flex-shrink-0 rounded-2xl glass-panel flex items-center justify-center text-brand-accent hover:bg-brand-accent/10 transition-all border-brand-accent/20 hover:scale-105 active:scale-95"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        {isEditingTitle ? (
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        ) : (
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        )}
                    </svg>
                  </button>
                </div>
            </section>

            {/* Banner for PDF Plan Reloading & Rules */}
            <div className="relative z-10 glass-panel-glow rounded-2xl p-4 md:p-5 border border-brand-accent/30 bg-gradient-to-r from-brand-accent/10 via-transparent to-transparent space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-accent/20 border border-brand-accent/30 flex items-center justify-center text-brand-accent text-xl shrink-0">
                            🛡️
                        </div>
                        <div>
                            <h4 className="text-sm font-display font-bold text-white uppercase tracking-wide">
                                {PROFILE_INFO.title}
                            </h4>
                            <p className="text-xs text-brand-accent/90 font-mono font-semibold">{PROFILE_INFO.priorities}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                        <button
                            onClick={() => setShowGuidelines(!showGuidelines)}
                            className="px-3.5 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 text-white text-xs font-mono rounded-xl transition-all border border-white/10 shrink-0 flex-1 sm:flex-none text-center whitespace-nowrap"
                        >
                            {showGuidelines ? 'Chiudi Regole' : '📋 Regole & Progressioni'}
                        </button>
                        {confirmingRestorePlan ? (
                            <div className="flex items-center gap-2 flex-1 sm:flex-none">
                                <button
                                    onClick={handleConfirmLoadOfficialPlan}
                                    className="px-3.5 py-2.5 min-h-[44px] bg-brand-accent hover:bg-brand-accent text-black text-xs font-display font-black uppercase tracking-wider rounded-xl transition-all flex-1 text-center whitespace-nowrap"
                                >
                                    Conferma
                                </button>
                                <button
                                    onClick={() => setConfirmingRestorePlan(false)}
                                    className="px-3 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 text-gray-300 text-xs font-mono rounded-xl transition-all whitespace-nowrap"
                                >
                                    {t('common.cancel')}
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setConfirmingRestorePlan(true)}
                                className="px-3.5 py-2.5 min-h-[44px] bg-brand-accent hover:bg-brand-accent text-black text-xs font-display font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(139, 225, 47,0.3)] shrink-0 flex-1 sm:flex-none text-center whitespace-nowrap"
                            >
                                Ripristina Scheda PDF
                            </button>
                        )}
                    </div>
                </div>

                {/* Collapsible Guidelines Box */}
                {showGuidelines && (
                    <div className="pt-3 border-t border-white/10 space-y-2 animate-fade-in text-xs text-gray-300">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono">
                            {PROFILE_INFO.rules.map((rule, idx) => (
                                <div key={idx} className="bg-black/40 p-2.5 rounded-xl border border-white/5 flex items-start gap-2">
                                    <span className="text-brand-accent font-bold shrink-0">⚡</span>
                                    <span>{rule}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
            
            {sections.startWorkout && (
                <section className="relative z-10">
                    <div className="flex justify-between items-center mb-5">
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-4 bg-brand-accent rounded-full" />
                            <h2 className="text-xs font-display font-black uppercase text-white tracking-[0.2em]">{t('dashboard.startWorkout.title')}</h2>
                        </div>
                        <button
                            onClick={() => setIsLayoutModalOpen(true)}
                            className="text-[10px] font-mono font-bold uppercase text-brand-accent border border-brand-accent/20 px-3.5 py-2 min-h-[36px] rounded-xl hover:bg-brand-accent/10 transition-all hover:border-brand-accent/50 whitespace-nowrap"
                        >
                           {t('common.customize')}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {sortedWorkoutPlan.map((day) => (
                              <WorkoutCard
                                  key={day.dayName}
                                  day={day.dayName}
                                  title={day.title}
                                  focus={day.focus}
                                  exerciseCount={day.exercises.length}
                                  theme={workoutDayTheme[day.dayName]}
                                  iconSvg={day.exercises[0]?.icon}
                                  isNext={day.dayName === nextWorkout}
                                  nextText="PROSSIMA"
                                  exercisesLabel={t('common.exercises')}
                                  onStart={onStartWorkout}
                              />
                          ))}
                    </div>
                </section>
            )}

            <div className="relative z-10 space-y-10">
                {sections.stats && <MiniStats log={log} />}

                {sections.goals && <Goals goals={goals} onUpdateGoals={onUpdateGoals} />}
                
                {sections.progressChart && (
                    <Suspense fallback={<div className="h-48 glass-panel rounded-2xl animate-pulse"></div>}>
                        <WeeklyProgressChart log={log} />
                    </Suspense>
                )}
            </div>

            <DashboardLayoutModal
                isOpen={isLayoutModalOpen}
                onClose={() => setIsLayoutModalOpen(false)}
                sections={sections}
                onUpdateSections={onUpdateSections}
            />
        </div>
    );
};

export default Dashboard;



import React, { useState, useMemo, lazy, Suspense } from 'react';
import { Goal, DashboardSections, ReminderSettings, WorkoutDayPlan, DayName, WorkoutLogEntry, Exercise, ExerciseLog, SetLog } from '../types';
import Goals from './Goals';
import DashboardLayoutModal from './DashboardLayoutModal';
import ReminderSettingsComponent from './ReminderSettings';
import useNotifications from '../hooks/useNotifications';
import { useTranslation } from '../context/I18nContext';
import { getExerciseDisplayName } from '../exerciseUtils';

const RestoreOptionsModal = lazy(() => import('./RestoreOptionsModal'));


export const BACKUP_KEYS = [
    'workoutLog',
    'workoutPlan',
    'weeklySchedule',
    'nutritionalPlan',
    'userGoals',
    'planVersion',
    'workoutReminders',
    'dashboardSections',
    'dashboardTitle',
    'language',
    'appState',
    'activeTab',
    'activeDay'
];


interface SettingsViewProps {
    goals: Goal[];
    reminders: ReminderSettings;
    sections: DashboardSections;
    workoutPlan: WorkoutDayPlan[];
    log: WorkoutLogEntry[];
    onUpdateGoals: (updatedGoals: Goal[]) => void;
    onUpdateReminders: React.Dispatch<React.SetStateAction<ReminderSettings>>;
    onUpdateSections: React.Dispatch<React.SetStateAction<DashboardSections>>;
    onGenerateFakeData: () => void;
    onResetAllData: () => void;
    onShowToast?: (msg: string) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ 
    goals, 
    reminders, 
    sections, 
    workoutPlan,
    log,
    onUpdateGoals, 
    onUpdateReminders, 
    onUpdateSections, 
    onGenerateFakeData,
    onResetAllData,
    onShowToast
}) => {
    const { t, locale } = useTranslation();
    const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
    const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
    const [pendingBackupData, setPendingBackupData] = useState<any | null>(null);
    const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const { isSupported, permission, requestPermission } = useNotifications(reminders);

    const notify = (type: 'success' | 'error', text: string) => {
        setStatusBanner({ type, text });
        onShowToast?.(text);
        setTimeout(() => setStatusBanner(null), 3500);
    };

    const reminderDays = useMemo(() => {
        const dayOrder: Record<DayName, number> = { 'Lunedì': 1, 'Martedì': 2, 'Mercoledì': 3, 'Giovedì': 4, 'Venerdì': 5, 'Sabato': 6 };
        return workoutPlan.map(p => p.dayName).sort((a, b) => dayOrder[a] - dayOrder[b]);
    }, [workoutPlan]);
    
    const handleBackup = () => {
        try {
            const backupData: { [key: string]: any } = {};
            BACKUP_KEYS.forEach(key => {
                const item = localStorage.getItem(key);
                if (item) {
                    try {
                        backupData[key] = JSON.parse(item);
                    } catch (e) {
                        console.error(`Could not parse localStorage item: ${key}`, e);
                        backupData[key] = item;
                    }
                }
            });
            
            const fullBackup = {
                app: 'la-scheda-di-giuseppe',
                version: '1.0.0',
                backupDate: new Date().toISOString(),
                data: backupData,
            };

            const jsonString = JSON.stringify(fullBackup, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const date = new Date().toISOString().slice(0, 10);
            a.href = url;
            a.download = `scheda-giuseppe-backup-${date}.json`;
            document.body.appendChild(a);
            a.click();
            
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);
            notify('success', t('settingsView.backup.backupSuccess'));
        } catch (error) {
            console.error("Creazione del backup fallita:", error);
            notify('error', t('settingsView.backup.backupError'));
        }
    };

    const handleRestore = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = e => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = event => {
                try {
                    const json = JSON.parse(event.target?.result as string);
                    
                    if (json.app === 'la-scheda-di-giuseppe' && json.data && typeof json.data === 'object') {
                        setPendingBackupData(json.data);
                        setIsRestoreModalOpen(true);
                    } else {
                        throw new Error("Invalid backup file format.");
                    }
                } catch (error) {
                    console.error("Error restoring data:", error);
                    notify('error', t('settingsView.backup.restoreError'));
                }
            };
            reader.readAsText(file);
        };
        input.click();
    };

    const handleConfirmRestore = ({ restoreSettings, restoreHistory }: { restoreSettings: boolean, restoreHistory: boolean }) => {
        if (!pendingBackupData) return;

        if (restoreSettings) {
            const backupPlan = pendingBackupData.workoutPlan;
            if (backupPlan && Array.isArray(backupPlan)) {
                const currentPlanString = localStorage.getItem('workoutPlan');
                const currentPlan: WorkoutDayPlan[] = currentPlanString ? JSON.parse(currentPlanString) : [];

                const currentIconMap = new Map<string, string | undefined>();
                currentPlan.forEach(day => {
                    day.exercises.forEach(ex => currentIconMap.set(ex.id, ex.icon));
                });

                const newPlan = backupPlan.map(backupDay => ({
                    ...backupDay,
                    exercises: backupDay.exercises.map((backupExercise: Exercise) => ({
                        ...backupExercise,
                        icon: currentIconMap.has(backupExercise.id) ? currentIconMap.get(backupExercise.id) : backupExercise.icon,
                    }))
                }));

                localStorage.setItem('workoutPlan', JSON.stringify(newPlan));
            }

            Object.keys(pendingBackupData).forEach(key => {
                if (key !== 'workoutLog' && key !== 'workoutPlan' && BACKUP_KEYS.includes(key)) {
                    localStorage.setItem(key, JSON.stringify(pendingBackupData[key]));
                }
            });
        }
    
        if (restoreHistory) {
            const backupLog = pendingBackupData.workoutLog;
            if (Array.isArray(backupLog)) {
                const currentLogString = localStorage.getItem('workoutLog');
                const currentLog: WorkoutLogEntry[] = currentLogString ? JSON.parse(currentLogString) : [];
    
                const mergedLogMap = new Map<number, WorkoutLogEntry>();
    
                for (const entry of backupLog) {
                    if (entry && typeof entry.date === 'number') {
                        mergedLogMap.set(entry.date, entry);
                    }
                }
    
                for (const entry of currentLog) {
                    if (entry && typeof entry.date === 'number') {
                        mergedLogMap.set(entry.date, entry);
                    }
                }
                
                const mergedLog = Array.from(mergedLogMap.values());
                mergedLog.sort((a, b) => a.date - b.date);
                localStorage.setItem('workoutLog', JSON.stringify(mergedLog));
            }
        }
        
        setIsRestoreModalOpen(false);
        setPendingBackupData(null);
        notify('success', t('settingsView.backup.restoreSuccess'));
        setTimeout(() => window.location.reload(), 900);
    };

    const handleExportCsv = (period: 'day' | 'week' | 'month') => {
        if (!log || log.length === 0) {
            notify('error', t('settingsView.export.noData'));
            return;
        }

        const now = new Date();
        const startTimeDate = new Date();

        if (period === 'day') {
            startTimeDate.setHours(0, 0, 0, 0);
        } else {
            const daysToSubtract = period === 'week' ? 7 : 30;
            startTimeDate.setDate(now.getDate() - daysToSubtract);
            startTimeDate.setHours(0, 0, 0, 0); 
        }

        const startTime = startTimeDate.getTime();
    
        let csvContent = "";
    
        const sortedLogs = [...log]
            .filter(entry => entry.date >= startTime)
            .sort((a, b) => a.date - b.date);
        
        if (sortedLogs.length === 0) {
            notify('error', t('settingsView.export.noData'));
            return;
        }
    
        sortedLogs.forEach(entry => {
            const date = new Date(entry.date);
            const dayPlan = workoutPlan.find(p => p.dayName === entry.dayName);
    
            csvContent += `DATA: ${date.toLocaleDateString(locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}\n`;
            if (entry.bodyWeight) {
                csvContent += `PESO CORPOREO: ${entry.bodyWeight} kg\n`;
            }
            if (entry.duration) {
                csvContent += `DURATA: ${Math.round(entry.duration / 60)} min\n`;
            }
            csvContent += "\n";
    
            if (dayPlan) {
                csvContent += `--- ${dayPlan.title.toUpperCase()} ---\n`;
            }
    
            Object.keys(entry.exercises || {}).forEach((exerciseId, index) => {
                const rawEx = entry.exercises[exerciseId] as ExerciseLog | SetLog[];
                const sets = (Array.isArray(rawEx) ? rawEx : (rawEx?.sets || [])).filter(s => s?.completed);
                if (sets.length === 0) return;

                const exerciseName = getExerciseDisplayName(exerciseId, workoutPlan);
                const variation = !Array.isArray(rawEx) && rawEx.selectedVariation ? ` (${rawEx.selectedVariation})` : '';
                const rpeString = !Array.isArray(rawEx) && rawEx.rpe ? ` - RPE ${rawEx.rpe}` : '';
                const notesString = !Array.isArray(rawEx) && rawEx.exerciseNotes ? ` (${rawEx.exerciseNotes})` : '';
                const setsFormatted = sets.map(s => `${String(s.weight).replace(',', '.')}kg × ${s.reps}`).join(', ');
    
                csvContent += `${index + 1}. ${exerciseName}${variation}: ${sets.length} serie [${setsFormatted}]${rpeString}${notesString}\n`;
            });
            
            if (entry.notes) {
                csvContent += `\nNOTE GENERALI:\n${entry.notes}\n`;
            }
    
            csvContent += "\n---\n\n";
        });
    
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        
        let suffix = 'settimanale';
        if (period === 'month') suffix = 'mensile';
        if (period === 'day') suffix = 'giornaliero';

        a.download = `diario-allenamento-${suffix}.csv`;
        a.href = url;
        
        document.body.appendChild(a);
        a.click();
        
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    };


    return (
        <div className="p-4 md:p-6 space-y-8 pb-24">
            <h1 className="text-3xl font-display font-black text-white uppercase tracking-tighter">{t('settingsView.title')}</h1>

            {statusBanner && (
                <div className={`p-3.5 rounded-xl border text-xs font-mono ${statusBanner.type === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
                    {statusBanner.text}
                </div>
            )}
            
            {sections.goals && <Goals goals={goals} onUpdateGoals={onUpdateGoals} />}

            {sections.reminders && (
                 <ReminderSettingsComponent 
                    settings={reminders}
                    onUpdate={onUpdateReminders}
                    permission={permission}
                    isSupported={isSupported}
                    requestPermission={requestPermission}
                    reminderDays={reminderDays}
                />
            )}
            
            <section>
                <h2 className="text-xs font-mono font-bold uppercase text-gray-500 mb-3 tracking-wider">{t('dashboard.customizeView')}</h2>
                <button 
                    onClick={() => setIsLayoutModalOpen(true)}
                    className="w-full text-left glass-panel rounded-2xl p-4 border border-white/10 hover:border-brand-accent/40 transition"
                >
                    <p className="font-display font-bold text-white">{t('layoutModal.title')}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{t('layoutModal.description')}</p>
                </button>
            </section>
            
            <section>
                <h2 className="text-xs font-mono font-bold uppercase text-gray-500 mb-3 tracking-wider">{t('settingsView.export.title')}</h2>
                <div className="glass-panel rounded-2xl p-4 md:p-5 border border-white/10 space-y-3">
                    <p className="text-xs text-gray-400 mb-2">{t('settingsView.export.description')}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                         <button
                            onClick={() => handleExportCsv('day')}
                            className="w-full text-center bg-white/5 hover:bg-brand-accent/15 border border-white/10 hover:border-brand-accent/40 text-white font-semibold py-3 rounded-xl transition text-sm flex flex-col items-center justify-center gap-1"
                        >
                            <span>📝 Oggi</span>
                            <span className="text-xs font-normal text-gray-400">{t('settingsView.export.buttonDaily')}</span>
                        </button>
                        <button
                            onClick={() => handleExportCsv('week')}
                            className="w-full text-center bg-white/5 hover:bg-brand-accent/15 border border-white/10 hover:border-brand-accent/40 text-white font-semibold py-3 rounded-xl transition text-sm flex flex-col items-center justify-center gap-1"
                        >
                            <span>📅 7 Giorni</span>
                            <span className="text-xs font-normal text-gray-400">{t('settingsView.export.buttonWeekly')}</span>
                        </button>
                        <button
                            onClick={() => handleExportCsv('month')}
                            className="w-full text-center bg-white/5 hover:bg-brand-accent/15 border border-white/10 hover:border-brand-accent/40 text-white font-semibold py-3 rounded-xl transition text-sm flex flex-col items-center justify-center gap-1"
                        >
                            <span>🗓️ 30 Giorni</span>
                            <span className="text-xs font-normal text-gray-400">{t('settingsView.export.buttonMonthly')}</span>
                        </button>
                    </div>
                </div>
            </section>
            
            <section>
                <h2 className="text-xs font-mono font-bold uppercase text-gray-500 mb-3 tracking-wider">{t('settingsView.backup.title')}</h2>
                <div className="glass-panel rounded-2xl p-4 md:p-5 border border-white/10 space-y-3">
                    <p className="text-xs text-gray-400 mb-2">{t('settingsView.backup.description')}</p>
                     <div className="flex justify-center mb-2">
                        <a 
                            href="https://drive.google.com/drive/my-drive" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-xs text-brand-accent hover:underline flex items-center gap-1"
                        >
                            {t('settingsView.backup.openDrive')}
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                        </a>
                    </div>
                    <button 
                        onClick={handleBackup}
                        className="w-full min-h-[44px] text-center bg-brand-accent hover:bg-brand-accent text-black font-display font-bold uppercase tracking-wider text-xs py-2.5 rounded-xl transition"
                    >
                        {t('settingsView.backup.backupButton')}
                    </button>
                    <button 
                        onClick={handleRestore}
                        className="w-full min-h-[44px] text-center bg-white/10 hover:bg-white/20 text-white font-display font-bold uppercase tracking-wider text-xs py-2.5 rounded-xl transition border border-white/10"
                    >
                        {t('settingsView.backup.restoreButton')}
                    </button>
                </div>
            </section>

            {/* Developer/Debug Section */}
            <section>
                <h2 className="text-xs font-mono font-bold uppercase text-gray-500 mb-3 tracking-wider">{t('settingsView.debug.title')}</h2>
                <div className="glass-panel rounded-2xl p-4 md:p-5 border border-red-500/30 space-y-3">
                    <p className="text-xs text-gray-400 mb-2">{t('settingsView.debug.description')}</p>
                    <button 
                        onClick={onGenerateFakeData}
                        className="w-full min-h-[44px] text-center bg-white/10 hover:bg-white/20 text-white font-semibold text-xs uppercase tracking-wider py-2.5 rounded-xl transition border border-white/10"
                    >
                        {t('settingsView.debug.generateButton')}
                    </button>
                    <button 
                        onClick={onResetAllData}
                        className="w-full min-h-[44px] text-center bg-red-800/80 hover:bg-red-700 text-white font-semibold text-xs uppercase tracking-wider py-2.5 rounded-xl transition"
                    >
                        {t('settingsView.debug.resetButton')}
                    </button>
                </div>
            </section>
            
            <DashboardLayoutModal
                isOpen={isLayoutModalOpen}
                onClose={() => setIsLayoutModalOpen(false)}
                sections={sections}
                onUpdateSections={onUpdateSections}
            />

            <Suspense fallback={null}>
                <RestoreOptionsModal
                    isOpen={isRestoreModalOpen}
                    onClose={() => {
                        setIsRestoreModalOpen(false);
                        setPendingBackupData(null);
                    }}
                    onConfirm={handleConfirmRestore}
                />
            </Suspense>
        </div>
    );
}
export default SettingsView;

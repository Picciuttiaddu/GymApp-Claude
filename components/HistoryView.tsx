import React, { useState, Suspense, lazy } from 'react';
import { WorkoutLogEntry, WorkoutDayPlan, ExerciseLog, SetLog } from '../types';
import { useTranslation } from '../context/I18nContext';
import { getExerciseDisplayName } from '../exerciseUtils';

const AiCoachModal = lazy(() => import('./AiCoachModal'));

interface HistoryViewProps {
    sortedLogs: WorkoutLogEntry[];
    workoutPlan: WorkoutDayPlan[];
    editingNoteDate: number | null;
    setEditingNoteDate: (date: number | null) => void;
    onUpdateNotesForEntry: (date: number, notes: string) => void;
    onDeleteLogEntry: (date: number) => void;
}

const formatDuration = (totalSeconds: number): string => {
    if (!totalSeconds || isNaN(totalSeconds) || totalSeconds <= 0) return '';
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
};

const formatDateSafely = (dateTimestamp: any, locale: string) => {
    try {
        const d = Number(dateTimestamp);
        if (!d || isNaN(d)) return 'Data non valida';
        return new Date(d).toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) {
        return 'Errore data';
    }
};

const HistoryView: React.FC<HistoryViewProps> = ({ sortedLogs, workoutPlan, editingNoteDate, setEditingNoteDate, onUpdateNotesForEntry, onDeleteLogEntry }) => {
    const { t, locale } = useTranslation();
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [isLoadingAi, setIsLoadingAi] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [aiAnalysisResult, setAiAnalysisResult] = useState<string | null>(null);
    const [selectedEntryForAi, setSelectedEntryForAi] = useState<WorkoutLogEntry | null>(null);
    const [expandedDates, setExpandedDates] = useState<Set<number>>(new Set());
    const [pendingDeleteDate, setPendingDeleteDate] = useState<number | null>(null);

    const toggleExpandSession = (dateKey: number) => {
        setExpandedDates(prev => {
            const next = new Set(prev);
            if (next.has(dateKey)) next.delete(dateKey);
            else next.add(dateKey);
            return next;
        });
    };

    const handleAnalyzeSession = async (entry: WorkoutLogEntry) => {
        if (!entry || !entry.exercises) return;
        const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) {
            setAiError(t('aiCoachModal.errorOffline'));
            setIsAiModalOpen(true);
            return;
        }
        setSelectedEntryForAi(entry);
        setIsAiModalOpen(true);
        setIsLoadingAi(true);
        setAiError(null);
        setAiAnalysisResult('');

        try {
            const dateStr = formatDateSafely(entry.date, locale);
            let sessionData = `Data: ${dateStr}\nDurata: ${formatDuration(entry.duration || 0) || 'N/D'}\nNote Atleta: ${entry.notes || 'Nessuna'}\n\nESERCIZI:\n`;

            Object.entries(entry.exercises || {}).forEach(([id, data]) => {
                const name = getExerciseDisplayName(id, workoutPlan);
                const exData = data as ExerciseLog | SetLog[];
                const sets = Array.isArray(exData) ? exData : exData?.sets;
                const variation = !Array.isArray(exData) ? exData?.selectedVariation : undefined;
                if (sets) {
                    const valid = sets.filter(s => s?.completed && (Number(s.weight) > 0 || Number(s.reps) > 0));
                    if (valid.length > 0) {
                        sessionData += `- ${name}${variation ? ` (${variation})` : ''}: ${valid.length} serie. `;
                        sessionData += valid.map(s => `${s.weight}kg x ${s.reps}`).join(', ');
                        sessionData += '\n';
                    }
                }
            });

            const { streamGeminiResponse } = await import('../services/gemini');
            await streamGeminiResponse(t('gemini.prompt', { sessionData }), "Sei un coach esperto.", (chunk) => setAiAnalysisResult(p => (p || '') + chunk));
        } catch (error) {
            setAiError(t('aiCoachModal.error'));
        } finally {
            setIsLoadingAi(false);
        }
    };

    return (
        <div className="p-4 md:p-6 space-y-8 pb-24">
            <div>
                <h2 className="text-3xl font-display font-black text-white tracking-tighter uppercase">{t('bottomNav.history')}</h2>
                <div className="h-1 w-12 bg-brand-accent mt-1"></div>
            </div>

            <div className="space-y-4">
                {sortedLogs.length > 0 ? (
                    sortedLogs.filter(e => e && e.date).map(entry => {
                        const isEditing = editingNoteDate === entry.date;
                        const isExpanded = expandedDates.has(entry.date);
                        const planForDay = workoutPlan.find(p => p.dayName === entry.dayName);

                        let completedSets = 0;
                        let totalVolume = 0;
                        const exerciseItems: { id: string; name: string; variation?: string; rpe?: string | number; notes?: string; sets: SetLog[] }[] = [];

                        Object.entries(entry.exercises || {}).forEach(([exId, raw]) => {
                            const exLog = raw as ExerciseLog | SetLog[];
                            const sets = Array.isArray(exLog) ? exLog : (exLog?.sets || []);
                            const validSets = sets.filter(s => s && s.completed && (Number(String(s.weight).replace(',', '.')) > 0 || Number(s.reps) > 0));
                            if (validSets.length > 0) {
                                completedSets += validSets.length;
                                validSets.forEach(s => {
                                    const r = Number(s.reps);
                                    const w = Number(String(s.weight).replace(',', '.'));
                                    if (!isNaN(r) && !isNaN(w) && r > 0 && w > 0) {
                                        totalVolume += r * w;
                                    }
                                });
                                exerciseItems.push({
                                    id: exId,
                                    name: getExerciseDisplayName(exId, workoutPlan),
                                    variation: !Array.isArray(exLog) ? exLog?.selectedVariation : undefined,
                                    rpe: !Array.isArray(exLog) ? exLog?.rpe : undefined,
                                    notes: !Array.isArray(exLog) ? exLog?.exerciseNotes : undefined,
                                    sets: validSets,
                                });
                            }
                        });

                        return (
                            <div key={`${entry.date}-${entry.dayName}`} className="glass-panel rounded-2xl p-5 border border-white/5 relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 -rotate-45 translate-x-16 -translate-y-16 pointer-events-none"></div>
                                
                                <div className="flex justify-between items-start gap-2 mb-3 relative z-10">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 mb-1 flex-wrap text-[11px] font-mono">
                                            <span className="font-display font-bold text-brand-accent uppercase tracking-widest">{entry.dayName}</span>
                                            <span aria-hidden="true" className="text-gray-600">·</span>
                                            <span className="text-gray-400 capitalize">
                                                {formatDateSafely(entry.date, locale)}
                                            </span>
                                        </div>
                                        <h3 className="text-lg sm:text-xl font-display font-black text-white uppercase tracking-tight truncate">{planForDay?.title || t('historyView.defaultTitle')}</h3>
                                        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-gray-400 mt-1.5 tabular-nums">
                                            {entry.duration ? (
                                                <span className="flex items-center gap-1">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    {formatDuration(entry.duration)}
                                                </span>
                                            ) : null}
                                            <span>{exerciseItems.length} {t('historyView.exercises').toLowerCase()}</span>
                                            <span>· {completedSets} {t('historyView.sets').toLowerCase()}</span>
                                            <span>· {Math.round(totalVolume).toLocaleString(locale)} kg</span>
                                            {entry.bodyWeight ? <span>· {entry.bodyWeight} kg {t('historyView.bodyWeight').toLowerCase()}</span> : null}
                                        </div>
                                    </div>
                                    <div className="flex gap-1.5 shrink-0">
                                        <button 
                                            onClick={() => handleAnalyzeSession(entry)} 
                                            className="p-2.5 bg-brand-accent/10 text-brand-accent rounded-xl border border-brand-accent/20 hover:bg-brand-accent/20 transition-colors"
                                            title={t('historyView.analyzeAi')}
                                            aria-label={t('historyView.analyzeAi')}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M9 21h6v-1H9v1zm3-19C7.58 2 4 5.58 4 10c0 2.76 1.4 5.19 3.5 6.61V19h9v-2.39c2.1-1.42 3.5-3.85 3.5-6.61 0-4.42-3.58-8-8-8zm0 13c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
                                            </svg>
                                        </button>
                                        <button 
                                            onClick={() => setEditingNoteDate(isEditing ? null : entry.date)} 
                                            className={`px-3 py-2 text-[10px] font-display font-bold uppercase tracking-widest rounded-xl border transition-all duration-300 ${isEditing ? 'bg-brand-accent text-black border-brand-accent' : 'bg-white/5 text-gray-300 border-white/10 hover:text-white hover:border-white/20'}`}
                                        >
                                            {isEditing ? t('common.save') : t('common.notes')}
                                        </button>
                                        <button 
                                            onClick={() => setPendingDeleteDate(entry.date)} 
                                            aria-label={t('common.delete')}
                                            className="p-2.5 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20 hover:bg-red-500/20 transition-colors"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                {exerciseItems.length > 0 && (
                                    <div className="relative z-10 mt-3 pt-3 border-t border-white/5">
                                        <button
                                            type="button"
                                            onClick={() => toggleExpandSession(entry.date)}
                                            className="flex items-center justify-between w-full text-left text-[11px] font-mono text-gray-300 hover:text-brand-accent transition-colors py-1"
                                        >
                                            <span className="uppercase tracking-wider font-semibold">
                                                {t('historyView.exercises')} ({exerciseItems.length})
                                            </span>
                                            <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180 text-brand-accent' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </button>

                                        {isExpanded && (
                                            <div className="mt-2.5 space-y-2">
                                                {exerciseItems.map(item => (
                                                    <div key={item.id} className="bg-black/30 rounded-xl p-3 border border-white/5">
                                                        <div className="flex items-center justify-between gap-2 mb-1">
                                                            <p className="text-xs font-display font-bold text-white">
                                                                {item.name}
                                                                {item.variation ? <span className="text-brand-accent font-mono text-[10px] ml-1.5">({item.variation})</span> : null}
                                                            </p>
                                                            {item.rpe ? <span className="text-[10px] font-mono font-bold text-brand-accent tabular-nums">RPE {item.rpe}</span> : null}
                                                        </div>
                                                        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-gray-300 tabular-nums">
                                                            {item.sets.map((s, idx) => (
                                                                <span key={idx} className="bg-white/5 px-2 py-0.5 rounded text-gray-200">
                                                                    {String(s.weight).replace(',', '.')}kg × {s.reps}
                                                                </span>
                                                            ))}
                                                        </div>
                                                        {item.notes ? <p className="text-[11px] font-mono text-gray-400 italic mt-1.5">{item.notes}</p> : null}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                                
                                <div className="relative z-10">
                                    {isEditing ? (
                                        <textarea 
                                            value={typeof entry.notes === 'string' ? entry.notes : ''} 
                                            onChange={(e) => onUpdateNotesForEntry(entry.date, e.target.value)} 
                                            rows={3} 
                                            className="w-full bg-black/40 text-white rounded-xl p-3 mt-3 border border-white/10 focus:border-brand-accent/50 focus:outline-none font-mono text-xs transition-colors"
                                            placeholder={t('historyView.notesPlaceholder')}
                                        />
                                    ) : (
                                        entry.notes && (
                                            <div className="mt-3 bg-black/25 p-3 rounded-xl border border-white/10">
                                                <p className="text-xs text-gray-300 font-mono italic line-clamp-3 leading-relaxed">
                                                    {String(entry.notes)}
                                                </p>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="glass-panel rounded-2xl p-12 border border-white/5 text-center">
                        <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">{t('historyView.noSessions')}</p>
                    </div>
                )}
            </div>

            {pendingDeleteDate !== null && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setPendingDeleteDate(null)}>
                    <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-4" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-display font-bold text-white">{t('common.delete')}</h3>
                        <p className="text-sm text-gray-300">{t('historyView.confirmDelete')}</p>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setPendingDeleteDate(null)} className="flex-1 py-3 min-h-[44px] rounded-xl bg-white/5 text-gray-300 font-display font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition">{t('common.cancel')}</button>
                            <button
                                onClick={() => {
                                    onDeleteLogEntry(pendingDeleteDate);
                                    setPendingDeleteDate(null);
                                }}
                                className="flex-1 py-3 min-h-[44px] rounded-xl bg-red-600 text-white font-display font-bold text-xs uppercase tracking-wider hover:bg-red-500 transition"
                            >
                                {t('common.delete')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Suspense fallback={null}>
                <AiCoachModal 
                    isOpen={isAiModalOpen} 
                    isLoading={isLoadingAi} 
                    error={aiError} 
                    analysisResult={aiAnalysisResult} 
                    onClose={() => setIsAiModalOpen(false)} 
                    onRetry={() => selectedEntryForAi && handleAnalyzeSession(selectedEntryForAi)} 
                />
            </Suspense>
        </div>
    );
};

export default HistoryView;
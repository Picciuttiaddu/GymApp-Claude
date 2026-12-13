
import React, { useMemo } from 'react';
import { WorkoutLogEntry } from '../types';
import { useTranslation } from '../context/I18nContext';

const calculatePeriodStats = (logs: WorkoutLogEntry[]) => {
    if (!Array.isArray(logs) || logs.length === 0) return { workouts: 0, volume: 0, avgVolume: 0 };
    const workoutDays = new Set<number>();
    let totalVolume = 0;
    logs.forEach(entry => {
        workoutDays.add(entry.date);
        let dayVolume = 0;
        if (entry.exercises) {
            Object.values(entry.exercises).forEach(ex => {
                if (ex.sets) {
                    ex.sets.forEach(set => {
                        if (set.completed && Number(set.reps) > 0 && Number(set.weight) > 0) {
                            dayVolume += Number(set.reps) * Number(set.weight);
                        }
                    });
                }
            });
        }
        totalVolume += dayVolume;
    });
    return { workouts: workoutDays.size, volume: totalVolume, avgVolume: workoutDays.size > 0 ? totalVolume / workoutDays.size : 0 };
};

const StatCard: React.FC<{ title: string; value: string; change: number | null }> = ({ title, value, change }) => {
    const isPositive = change !== null && change >= 0;
    return (
        <div className="glass-panel p-5 border-brand-accent/5 hover:border-brand-accent/20 transition-all duration-500 group relative overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-brand-accent/5 rounded-bl-full -mr-10 -mt-10 group-hover:bg-brand-accent/10 transition-colors duration-500" />
            <div className="absolute top-2 right-2 flex gap-0.5 opacity-20">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="w-1 h-1 rounded-full bg-brand-accent" />
                ))}
            </div>
            
            <p className="text-[9px] font-mono text-gray-500 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                <span className="w-1 h-1 bg-brand-accent/40 rounded-full" />
                {title}
            </p>
            
            <div className="flex items-end justify-between gap-2 relative z-10">
                <p className="text-4xl font-display font-black text-white tracking-tighter leading-none tabular-nums group-hover:text-brand-accent transition-colors duration-500">{value}</p>
                {change !== null && isFinite(change) && (
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-lg border ${isPositive ? 'bg-green-500/5 border-green-500/20 text-green-400' : 'bg-red-500/5 border-red-500/20 text-red-400'}`}>
                        <span className="text-[10px] font-mono font-bold tabular-nums">
                            {change > 0 ? '+' : change < 0 ? '-' : ''}{Math.abs(change).toFixed(0)}%
                        </span>
                    </div>
                )}
            </div>

            {/* Bottom accent line */}
            <div className="absolute bottom-0 left-0 h-[1px] w-0 bg-brand-accent group-hover:w-full transition-all duration-700" />
        </div>
    );
};

const MiniStats: React.FC<{ log: WorkoutLogEntry[] }> = ({ log }) => {
    const { t } = useTranslation();
    const stats = useMemo(() => {
        const now = Date.now();
        const weekAgo = now - (7 * 24 * 60 * 60 * 1000);
        const twoWeeksAgo = now - (14 * 24 * 60 * 60 * 1000);
        const validLogs = log || [];
        const currentPeriod = calculatePeriodStats(validLogs.filter(l => l.date >= weekAgo));
        const prevPeriod = calculatePeriodStats(validLogs.filter(l => l.date >= twoWeeksAgo && l.date < weekAgo));
        const calcChange = (cur: number, pre: number) => pre === 0 ? (cur > 0 ? 100 : 0) : ((cur - pre) / pre) * 100;
        return { current: currentPeriod, change: { workouts: calcChange(currentPeriod.workouts, prevPeriod.workouts), volume: calcChange(currentPeriod.volume, prevPeriod.volume) } };
    }, [log]);

    return (
        <section>
             <div className="flex items-center gap-2 mb-4">
                 <div className="w-1 h-4 bg-brand-accent rounded-full" />
                 <h2 className="text-sm font-display font-black uppercase text-white tracking-widest">{t('dashboard.viewTitle.week')}</h2>
             </div>
             <div className="grid grid-cols-2 gap-4">
                 <StatCard title={t('dashboard.stats.workouts')} value={stats.current.workouts.toString()} change={stats.change.workouts} />
                 <StatCard title={t('dashboard.stats.totalVolume')} value={stats.current.volume >= 1000 ? `${(stats.current.volume/1000).toFixed(1)}k` : Math.round(stats.current.volume).toString()} change={stats.change.volume} />
             </div>
        </section>
    );
};

export default MiniStats;

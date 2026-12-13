import React, { useMemo } from 'react';
import { WorkoutLogEntry, SetLog } from '../types';
import { useTranslation } from '../context/I18nContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface WeeklyProgressChartProps {
  log: WorkoutLogEntry[];
}

const calculateVolume = (entry: WorkoutLogEntry): number => {
    let dayVolume = 0;
    if (entry && entry.exercises && typeof entry.exercises === 'object') {
        Object.values(entry.exercises).forEach((exData: any) => {
            const sets = Array.isArray(exData) ? exData : exData?.sets;
            if (Array.isArray(sets)) {
                sets.forEach(set => {
                    if (set && typeof set === 'object' && set.completed && Number(set.reps) > 0 && Number(set.weight) > 0) {
                        dayVolume += Number(set.reps) * Number(set.weight);
                    }
                });
            }
        });
    }
    return dayVolume;
};


const WeeklyProgressChart: React.FC<WeeklyProgressChartProps> = ({ log }) => {
    const { t, locale } = useTranslation();

    const chartData = useMemo(() => {
        const data: { name: string, volume: number }[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const validLog = Array.isArray(log) ? log : [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateTimestamp = date.getTime();
            
            const logsForDay = validLog.filter(l => {
                 if (!l || typeof l.date !== 'number') return false;
                 const logDate = new Date(l.date);
                 logDate.setHours(0, 0, 0, 0);
                 return logDate.getTime() === dateTimestamp;
            });

            const totalVolume = logsForDay.reduce((sum, currentLog) => sum + calculateVolume(currentLog), 0);

            data.push({
                name: date.toLocaleDateString(locale, { weekday: 'short' }),
                volume: Math.round(totalVolume)
            });
        }
        return data;
    }, [log, locale]);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="glass-panel p-3 border-brand-accent/30 shadow-2xl">
                    <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-1">{label}</p>
                    <p className="text-sm font-display font-black text-brand-accent uppercase">
                        {`${payload[0].value.toLocaleString(locale)} kg`}
                    </p>
                </div>
            );
        }
        return null;
    };

    const hasData = useMemo(() => chartData.some(d => d.volume > 0), [chartData]);

    if (!hasData) {
        return (
             <section>
                 <div className="flex items-center gap-2 mb-4">
                    <div className="w-1 h-4 bg-brand-accent rounded-full" />
                    <h2 className="text-sm font-display font-black uppercase text-white tracking-widest">{t('dashboard.progressChart.title')}</h2>
                 </div>
                 <div className="glass-panel p-4 border-brand-accent/10 h-48 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                    </div>
                    <p className="text-xs font-display font-bold text-gray-400 uppercase tracking-widest">{t('dashboard.progressChart.noData')}</p>
                    <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest mt-1">{t('dashboard.progressChart.noDataSub')}</p>
                 </div>
            </section>
        );
    }
    
    return (
        <section>
             <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-4 bg-brand-accent rounded-full" />
                <h2 className="text-sm font-display font-black uppercase text-white tracking-widest">{t('dashboard.progressChart.title')}</h2>
             </div>
             <div className="glass-panel p-4 border-brand-accent/10 h-52 md:h-64 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '16px 16px' }} />
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis 
                            dataKey="name" 
                            stroke="rgba(255,255,255,0.3)" 
                            fontSize={10} 
                            tickLine={false} 
                            axisLine={false} 
                            tick={{ fontFamily: 'JetBrains Mono', fill: 'rgba(255,255,255,0.5)' }}
                        />
                        <YAxis 
                            stroke="rgba(255,255,255,0.3)" 
                            fontSize={10} 
                            tickLine={false} 
                            axisLine={false} 
                            width={42}
                            tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`}
                            tick={{ fontFamily: 'JetBrains Mono', fill: 'rgba(255,255,255,0.5)' }}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
                        <Bar 
                            dataKey="volume" 
                            fill="#8BE12F" 
                            radius={[4, 4, 0, 0]}
                            animationDuration={1500}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
};

export default WeeklyProgressChart;
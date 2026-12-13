import React, { useState, useMemo, useCallback } from 'react';
import { WorkoutLogEntry, SetLog, WorkoutDayPlan, ExerciseLog } from '../types';
import { useTranslation } from '../context/I18nContext';
import { 
    getExerciseDisplayName, 
    normalizeExerciseName, 
    calculate1RM, 
    getExerciseMuscleGroup, 
    MuscleGroupCategory 
} from '../exerciseUtils';
import { 
    AreaChart, 
    Area, 
    BarChart, 
    Bar, 
    LineChart, 
    Line, 
    CartesianGrid, 
    XAxis, 
    YAxis, 
    Tooltip, 
    ResponsiveContainer,
    Cell
} from 'recharts';
import { 
    Trophy, 
    Flame, 
    TrendingUp, 
    Dumbbell, 
    Calendar, 
    Clock, 
    Scale, 
    Search, 
    Share2, 
    Sparkles, 
    Layers, 
    Award, 
    Activity, 
    CheckCircle2, 
    ArrowUpRight,
    ArrowDownRight,
    Minus,
    Languages,
    Hash,
    Repeat
} from 'lucide-react';

export type StatsDateRange = 'week' | '1m' | '3m' | '6m' | '1y' | 'all';
export type StatsSubTab = 'overview' | 'exercises' | 'muscles' | 'records' | 'bodyweight';
export type LanguageMode = 'dual' | 'it' | 'en';
export type OverviewChartMetric = 'volume' | 'reps' | 'sets' | 'avgReps';
export type ExerciseChartMetric = 'maxWeight' | 'maxReps' | 'sets' | '1rm' | 'volume';
export type RecordFilterType = 'all' | 'weight' | 'reps' | 'volume';

// Format duration
const formatTotalDuration = (totalSeconds: number, langMode: LanguageMode): string => {
    if (!totalSeconds || totalSeconds < 0) return `0h 00m`;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
};

const formatAvgDuration = (totalSeconds: number): string => {
    if (!totalSeconds || totalSeconds <= 0) return '0m 00s';
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
};

// Start of the week (Monday)
const getWeekStart = (d: Date): Date => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(date.setDate(diff));
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
};

// Muscle colors
const MUSCLE_COLORS: Record<MuscleGroupCategory, string> = {
    'Petto': '#8BE12F',
    'Dorso': '#3B82F6',
    'Gambe': '#10B981',
    'Spalle': '#F59E0B',
    'Braccia': '#8B5CF6',
    'Polpacci & Core': '#EC4899',
};

// Muscle bilingual dictionary
const MUSCLE_TRANSLATIONS: Record<MuscleGroupCategory, { it: string; en: string }> = {
    'Petto': { it: 'Petto', en: 'Chest' },
    'Dorso': { it: 'Dorso', en: 'Back' },
    'Gambe': { it: 'Gambe', en: 'Legs' },
    'Spalle': { it: 'Spalle', en: 'Shoulders' },
    'Braccia': { it: 'Braccia', en: 'Arms' },
    'Polpacci & Core': { it: 'Polpacci & Core', en: 'Calves & Core' }
};

// Weekday bilingual dictionary
const WEEKDAY_LOCALES = [
    { it: 'Lunedì', en: 'Monday', shortIt: 'Lun', shortEn: 'Mon' },
    { it: 'Martedì', en: 'Tuesday', shortIt: 'Mar', shortEn: 'Tue' },
    { it: 'Mercoledì', en: 'Wednesday', shortIt: 'Mer', shortEn: 'Wed' },
    { it: 'Giovedì', en: 'Thursday', shortIt: 'Gio', shortEn: 'Thu' },
    { it: 'Venerdì', en: 'Friday', shortIt: 'Ven', shortEn: 'Fri' },
    { it: 'Sabato', en: 'Saturday', shortIt: 'Sab', shortEn: 'Sat' },
    { it: 'Domenica', en: 'Sunday', shortIt: 'Dom', shortEn: 'Sun' },
];

interface StatisticsViewProps {
    log: WorkoutLogEntry[];
    workoutPlan: WorkoutDayPlan[];
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({ log, workoutPlan }) => {
    const { t, locale, setLocale } = useTranslation();
    
    // Dual language display mode ('dual' by default, or 'it', or 'en')
    const [langMode, setLangMode] = useState<LanguageMode>('dual');
    const [statsDateRange, setStatsDateRange] = useState<StatsDateRange>('1m');
    const [activeSubTab, setActiveSubTab] = useState<StatsSubTab>('overview');
    
    // Overview chart metric selector
    const [overviewMetric, setOverviewMetric] = useState<OverviewChartMetric>('volume');

    // Exercise progression tab state
    const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
    const [exerciseSearchTerm, setExerciseSearchTerm] = useState<string>('');
    const [exerciseMetric, setExerciseMetric] = useState<ExerciseChartMetric>('maxWeight');

    // PR trophy room tab state
    const [prFilterMuscle, setPrFilterMuscle] = useState<string>('all');
    const [prRecordType, setPrRecordType] = useState<RecordFilterType>('all');
    const [prSearchTerm, setPrSearchTerm] = useState<string>('');

    // Notification toast
    const [copyNotification, setCopyNotification] = useState<string | null>(null);

    // Bilingual label helper
    const dual = useCallback((itText: string, enText: string, separator = ' · '): string => {
        if (langMode === 'it') return itText;
        if (langMode === 'en') return enText;
        return `${itText}${separator}${enText}`;
    }, [langMode]);

    // Number formatter
    const formatNumber = useCallback((num: number): string => {
        if (num >= 1000000) {
            return `${(num / 1000000).toFixed(2)}M`;
        }
        if (num >= 1000) {
            return `${(num / 1000).toFixed(1)}k`;
        }
        return Math.round(num).toLocaleString(langMode === 'en' ? 'en-US' : 'it-IT');
    }, [langMode]);

    // Volume calculator for entries
    const calculateVolume = useCallback((logEntries: WorkoutLogEntry[]): number => {
        return logEntries.reduce((acc, entry) => {
            let dayVolume = 0;
            if (entry && entry.exercises && typeof entry.exercises === 'object') {
                Object.values(entry.exercises).forEach(exerciseLog => {
                    if (exerciseLog && Array.isArray(exerciseLog.sets)) {
                        exerciseLog.sets.forEach(set => {
                            if (set && typeof set === 'object' && set.completed && Number(set.reps) > 0 && Number(set.weight) > 0) {
                                dayVolume += Number(set.reps) * Number(set.weight);
                            }
                        });
                    }
                });
            }
            return acc + dayVolume;
        }, 0);
    }, []);

    // Filter logs based on date range
    const { filteredLogs, priorPeriodLogs, rangeDurationDays } = useMemo(() => {
        const now = new Date();
        const end = now.getTime();
        let start = new Date();
        let durationDays = 30;

        switch (statsDateRange) {
            case 'week':
                start.setDate(now.getDate() - 7);
                durationDays = 7;
                break;
            case '1m':
                start.setMonth(now.getMonth() - 1);
                durationDays = 30;
                break;
            case '3m':
                start.setMonth(now.getMonth() - 3);
                durationDays = 90;
                break;
            case '6m':
                start.setMonth(now.getMonth() - 6);
                durationDays = 180;
                break;
            case '1y':
                start.setFullYear(now.getFullYear() - 1);
                durationDays = 365;
                break;
            case 'all':
            default:
                start = new Date(0);
                durationDays = 3650;
                break;
        }
        start.setHours(0, 0, 0, 0);
        
        const validLog = Array.isArray(log) ? log : [];
        const currentFiltered = validLog.filter(entry => 
            entry && typeof entry.date === 'number' && entry.date >= start.getTime() && entry.date <= end
        );

        let priorFiltered: WorkoutLogEntry[] = [];
        if (statsDateRange !== 'all') {
            const priorStart = new Date(start.getTime() - durationDays * 24 * 60 * 60 * 1000);
            const priorEnd = start.getTime();
            priorFiltered = validLog.filter(entry =>
                entry && typeof entry.date === 'number' && entry.date >= priorStart.getTime() && entry.date < priorEnd
            );
        }

        return {
            filteredLogs: currentFiltered,
            priorPeriodLogs: priorFiltered,
            rangeDurationDays: durationDays
        };
    }, [log, statsDateRange]);

    // Aggregate core statistics for current period (Workouts, Duration, Volume, Sets, Reps)
    const aggregateStats = useMemo(() => {
        if (filteredLogs.length === 0) {
            const emptyStat = { sum: 0, max: 0, min: 0, avg: 0 };
            return {
                workouts: 0,
                time: emptyStat,
                volume: { sum: 0, avg: 0 },
                series: { sum: 0, avgPerWorkout: 0 },
                reps: { sum: 0, avgPerSet: 0, avgPerWorkout: 0, maxInSet: 0 },
                weight: { max: 0, avg: 0 },
                frequencyPerWeek: 0,
                tonnage: 0,
                avgRpe: 0
            };
        }

        let allCompletedSets: SetLog[] = [];
        const workoutDays = new Set<number>();
        const rpeValues: number[] = [];

        filteredLogs.forEach(entry => {
            if (!entry) return;
            workoutDays.add(entry.date);
            if (entry.exercises && typeof entry.exercises === 'object') {
                Object.values(entry.exercises).forEach(ex => {
                    if (ex && typeof ex === 'object') {
                        if (ex.rpe && !isNaN(Number(ex.rpe)) && Number(ex.rpe) > 0) {
                            rpeValues.push(Number(ex.rpe));
                        }
                        if (Array.isArray(ex.sets)) {
                            allCompletedSets.push(...ex.sets.filter(s => s && s.completed && Number(s.weight) > 0 && Number(s.reps) > 0));
                        }
                    }
                });
            }
        });

        const workoutDurations = filteredLogs
            .map(entry => entry?.duration)
            .filter((d): d is number => typeof d === 'number' && d > 0);

        const timeStats = {
            sum: workoutDurations.reduce((a, b) => a + b, 0),
            max: workoutDurations.length > 0 ? Math.max(...workoutDurations) : 0,
            min: workoutDurations.length > 0 ? Math.min(...workoutDurations) : 0,
            avg: workoutDurations.length > 0 ? workoutDurations.reduce((a, b) => a + b, 0) / workoutDurations.length : 0,
        };

        const workoutCount = workoutDays.size;
        const totalVolume = allCompletedSets.reduce((sum, s) => sum + (Number(s.weight) * Number(s.reps)), 0);
        const totalReps = allCompletedSets.reduce((sum, s) => sum + Number(s.reps), 0);
        const totalSets = allCompletedSets.length;
        const weights = allCompletedSets.map(s => Number(s.weight));
        const repsList = allCompletedSets.map(s => Number(s.reps));

        const weeksCount = Math.max(1, rangeDurationDays / 7);
        const frequencyPerWeek = Math.round((workoutCount / weeksCount) * 10) / 10;

        const avgRpe = rpeValues.length > 0 
            ? Math.round((rpeValues.reduce((a, b) => a + b, 0) / rpeValues.length) * 10) / 10 
            : 0;

        return {
            workouts: workoutCount,
            time: timeStats,
            volume: { sum: totalVolume, avg: workoutCount > 0 ? Math.round(totalVolume / workoutCount) : 0 },
            series: { 
                sum: totalSets, 
                avgPerWorkout: workoutCount > 0 ? Math.round((totalSets / workoutCount) * 10) / 10 : 0 
            },
            reps: { 
                sum: totalReps, 
                avgPerSet: totalSets > 0 ? Math.round((totalReps / totalSets) * 10) / 10 : 0,
                avgPerWorkout: workoutCount > 0 ? Math.round(totalReps / workoutCount) : 0,
                maxInSet: repsList.length > 0 ? Math.max(...repsList) : 0
            },
            weight: {
                max: weights.length > 0 ? Math.max(...weights) : 0,
                avg: weights.length > 0 ? Math.round((weights.reduce((a, b) => a + b, 0) / weights.length) * 10) / 10 : 0
            },
            frequencyPerWeek,
            tonnage: Math.round((totalVolume / 1000) * 10) / 10,
            avgRpe
        };
    }, [filteredLogs, rangeDurationDays]);

    // Prior period comparison with Reps, Sets, and Volume deltas
    const priorStats = useMemo(() => {
        if (priorPeriodLogs.length === 0) return null;
        
        let priorSetsCount = 0;
        let priorRepsCount = 0;
        let priorVolume = 0;
        const priorWorkoutDays = new Set<number>();

        priorPeriodLogs.forEach(entry => {
            if (!entry) return;
            priorWorkoutDays.add(entry.date);
            if (entry.exercises) {
                Object.values(entry.exercises).forEach(ex => {
                    if (ex && Array.isArray(ex.sets)) {
                        ex.sets.forEach(s => {
                            if (s && s.completed && Number(s.weight) > 0 && Number(s.reps) > 0) {
                                priorSetsCount++;
                                priorRepsCount += Number(s.reps);
                                priorVolume += Number(s.weight) * Number(s.reps);
                            }
                        });
                    }
                });
            }
        });

        const volumeDeltaPct = priorVolume > 0 
            ? Math.round(((aggregateStats.volume.sum - priorVolume) / priorVolume) * 100) 
            : null;
        const workoutsDelta = aggregateStats.workouts - priorWorkoutDays.size;
        const repsDelta = aggregateStats.reps.sum - priorRepsCount;
        const repsDeltaPct = priorRepsCount > 0 ? Math.round((repsDelta / priorRepsCount) * 100) : null;
        const setsDelta = aggregateStats.series.sum - priorSetsCount;

        return {
            priorVolume,
            priorWorkouts: priorWorkoutDays.size,
            priorReps: priorRepsCount,
            priorSets: priorSetsCount,
            volumeDeltaPct,
            workoutsDelta,
            repsDelta,
            repsDeltaPct,
            setsDelta
        };
    }, [priorPeriodLogs, aggregateStats]);

    // Active streak calculation (consecutive active training weeks)
    const streakWeeks = useMemo(() => {
        if (!log || log.length === 0) return 0;
        const validDates = log
            .map(e => e.date)
            .filter((d): d is number => typeof d === 'number')
            .sort((a, b) => b - a);

        if (validDates.length === 0) return 0;

        const weeksSet = new Set<string>();
        validDates.forEach(dateNum => {
            const start = getWeekStart(new Date(dateNum));
            weeksSet.add(start.toISOString().split('T')[0]);
        });

        const currentWeekStart = getWeekStart(new Date());
        let currentIter = new Date(currentWeekStart);
        let streak = 0;

        const curKey = currentIter.toISOString().split('T')[0];
        if (!weeksSet.has(curKey)) {
            currentIter.setDate(currentIter.getDate() - 7);
            const prevKey = currentIter.toISOString().split('T')[0];
            if (!weeksSet.has(prevKey)) return 0;
        }

        while (true) {
            const key = currentIter.toISOString().split('T')[0];
            if (weeksSet.has(key)) {
                streak++;
                currentIter.setDate(currentIter.getDate() - 7);
            } else {
                break;
            }
        }

        return streak;
    }, [log]);

    // Weekday distribution (frequency on Mon, Tue, Wed...)
    const weekdayDistribution = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        filteredLogs.forEach(entry => {
            const d = new Date(entry.date);
            const jsDay = d.getDay();
            const index = jsDay === 0 ? 6 : jsDay - 1;
            counts[index]++;
        });

        return WEEKDAY_LOCALES.map((item, idx) => ({
            day: langMode === 'en' ? item.shortEn : langMode === 'it' ? item.shortIt : `${item.shortIt}/${item.shortEn}`,
            fullName: langMode === 'en' ? item.en : langMode === 'it' ? item.it : `${item.it} (${item.en})`,
            count: counts[idx]
        }));
    }, [filteredLogs, langMode]);

    // Available exercises
    const allAvailableExercises = useMemo(() => {
        const map = new Map<string, { id: string; name: string; muscle: MuscleGroupCategory; count: number }>();

        workoutPlan.forEach(plan => {
            plan.exercises?.forEach(ex => {
                const displayName = ex.name || ex.id;
                const norm = normalizeExerciseName(displayName);
                const muscle = getExerciseMuscleGroup(displayName);
                if (!map.has(norm)) {
                    map.set(norm, { id: ex.id, name: displayName, muscle, count: 0 });
                }
            });
        });

        log.forEach(entry => {
            if (!entry.exercises) return;
            Object.keys(entry.exercises).forEach(exId => {
                const displayName = getExerciseDisplayName(exId, workoutPlan);
                const norm = normalizeExerciseName(displayName);
                const muscle = getExerciseMuscleGroup(displayName);
                const existing = map.get(norm);
                if (existing) {
                    existing.count += 1;
                } else {
                    map.set(norm, { id: exId, name: displayName, muscle, count: 1 });
                }
            });
        });

        return Array.from(map.values()).sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return a.name.localeCompare(b.name);
        });
    }, [workoutPlan, log]);

    // Select default exercise
    React.useEffect(() => {
        if (!selectedExerciseId && allAvailableExercises.length > 0) {
            setSelectedExerciseId(allAvailableExercises[0].id);
        }
    }, [selectedExerciseId, allAvailableExercises]);

    // Personal Records (Weight PR, Reps PR, and Volume PR)
    const allPersonalRecords = useMemo(() => {
        interface RecordEntry {
            id: string;
            name: string;
            muscle: MuscleGroupCategory;
            weight: number;
            repsAtWeight: number;
            maxReps: number;
            weightAtMaxReps: number;
            bestSetVolume: number;
            estimated1RM: number;
            date: number;
            isRecent: number;
            bestSetString: string;
            bestRepsString: string;
            totalTimesPerformed: number;
        }

        const recordsMap: Record<string, RecordEntry> = {};
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

        log.forEach(entry => {
            if (!entry.exercises) return;
            Object.entries(entry.exercises).forEach(([exId, data]) => {
                const exData = data as ExerciseLog | SetLog[];
                let sets: SetLog[] = [];
                if (Array.isArray(exData)) sets = exData;
                else if (exData && typeof exData === 'object' && Array.isArray(exData.sets)) sets = exData.sets;

                const displayName = getExerciseDisplayName(exId, workoutPlan);
                const normName = normalizeExerciseName(displayName);
                const muscle = getExerciseMuscleGroup(displayName);

                sets.forEach(set => {
                    if (set && set.completed && Number(set.weight) > 0 && Number(set.reps) > 0) {
                        const weight = Number(set.weight);
                        const reps = Number(set.reps);
                        const current1RM = calculate1RM(weight, reps);
                        const setVolume = weight * reps;

                        if (!recordsMap[normName]) {
                            recordsMap[normName] = {
                                id: exId,
                                name: displayName,
                                muscle,
                                weight,
                                repsAtWeight: reps,
                                maxReps: reps,
                                weightAtMaxReps: weight,
                                bestSetVolume: setVolume,
                                estimated1RM: current1RM,
                                date: entry.date,
                                isRecent: entry.date >= thirtyDaysAgo ? 1 : 0,
                                bestSetString: `${weight} kg × ${reps}`,
                                bestRepsString: `${reps} reps (${weight} kg)`,
                                totalTimesPerformed: 1
                            };
                        } else {
                            recordsMap[normName].totalTimesPerformed += 1;
                            
                            // Max Weight Record
                            if (weight > recordsMap[normName].weight || 
                                (weight === recordsMap[normName].weight && reps > recordsMap[normName].repsAtWeight)) {
                                recordsMap[normName].weight = weight;
                                recordsMap[normName].repsAtWeight = reps;
                                recordsMap[normName].date = entry.date;
                                recordsMap[normName].isRecent = entry.date >= thirtyDaysAgo ? 1 : 0;
                                recordsMap[normName].bestSetString = `${weight} kg × ${reps}`;
                            }

                            // Max Reps Record
                            if (reps > recordsMap[normName].maxReps) {
                                recordsMap[normName].maxReps = reps;
                                recordsMap[normName].weightAtMaxReps = weight;
                                recordsMap[normName].bestRepsString = `${reps} reps (${weight} kg)`;
                            }

                            // Best Set Volume
                            if (setVolume > recordsMap[normName].bestSetVolume) {
                                recordsMap[normName].bestSetVolume = setVolume;
                            }

                            // Estimated 1RM
                            if (current1RM > recordsMap[normName].estimated1RM) {
                                recordsMap[normName].estimated1RM = current1RM;
                            }
                        }
                    }
                });
            });
        });

        return Object.values(recordsMap);
    }, [log, workoutPlan]);

    // Muscle group breakdown with sets, reps, and volume
    const muscleBreakdown = useMemo(() => {
        const stats: Record<MuscleGroupCategory, { volume: number; sets: number; reps: number; exercisesCount: Set<string> }> = {
            'Petto': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
            'Dorso': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
            'Gambe': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
            'Spalle': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
            'Braccia': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
            'Polpacci & Core': { volume: 0, sets: 0, reps: 0, exercisesCount: new Set() },
        };

        filteredLogs.forEach(entry => {
            if (!entry.exercises) return;
            Object.entries(entry.exercises).forEach(([exId, data]) => {
                const displayName = getExerciseDisplayName(exId, workoutPlan);
                const muscle = getExerciseMuscleGroup(displayName);
                const exData = data as ExerciseLog | SetLog[];
                let sets: SetLog[] = [];
                if (Array.isArray(exData)) sets = exData;
                else if (exData && typeof exData === 'object' && Array.isArray(exData.sets)) sets = exData.sets;

                sets.forEach(set => {
                    if (set && set.completed && Number(set.weight) > 0 && Number(set.reps) > 0) {
                        const setVolume = Number(set.weight) * Number(set.reps);
                        stats[muscle].volume += setVolume;
                        stats[muscle].sets += 1;
                        stats[muscle].reps += Number(set.reps);
                        stats[muscle].exercisesCount.add(normalizeExerciseName(displayName));
                    }
                });
            });
        });

        const totalVol = Object.values(stats).reduce((acc, curr) => acc + curr.volume, 0);

        return (Object.keys(stats) as MuscleGroupCategory[]).map(muscle => {
            const item = stats[muscle];
            const pct = totalVol > 0 ? Math.round((item.volume / totalVol) * 100) : 0;
            const muscleNameBilingual = langMode === 'en' 
                ? MUSCLE_TRANSLATIONS[muscle].en 
                : langMode === 'it' 
                ? MUSCLE_TRANSLATIONS[muscle].it 
                : `${MUSCLE_TRANSLATIONS[muscle].it} · ${MUSCLE_TRANSLATIONS[muscle].en}`;

            return {
                muscle,
                displayName: muscleNameBilingual,
                volume: Math.round(item.volume),
                sets: item.sets,
                reps: item.reps,
                percentage: pct,
                color: MUSCLE_COLORS[muscle]
            };
        }).sort((a, b) => b.volume - a.volume);
    }, [filteredLogs, workoutPlan, langMode]);

    // Selected exercise progression data with progressive overload indicators (Reps, Sets, Weight)
    const selectedExerciseData = useMemo(() => {
        if (!selectedExerciseId) return null;
        const targetExerciseName = getExerciseDisplayName(selectedExerciseId, workoutPlan);
        const normTarget = normalizeExerciseName(targetExerciseName);

        interface SessionRecord {
            date: number;
            dateStr: string;
            dayName: string;
            maxWeight: number;
            maxReps: number;
            totalReps: number;
            estimated1RM: number;
            volume: number;
            setsCount: number;
            sets: SetLog[];
            rpe?: number | string;
            notes?: string;
            // Overload indicators vs previous session
            weightDelta?: number;
            repsDelta?: number;
            setsDelta?: number;
        }

        const sessions: SessionRecord[] = [];
        const sortedLogs = [...log].sort((a, b) => a.date - b.date);

        sortedLogs.forEach(entry => {
            if (!entry.exercises) return;
            for (const [candidateId, data] of Object.entries(entry.exercises)) {
                const candidateName = getExerciseDisplayName(candidateId, workoutPlan);
                if (normalizeExerciseName(candidateName) === normTarget) {
                    const exData = data as ExerciseLog | SetLog[];
                    let rawSets: SetLog[] = [];
                    let rpe: number | string | undefined;
                    let notes: string | undefined;

                    if (Array.isArray(exData)) rawSets = exData;
                    else if (exData && typeof exData === 'object') {
                        rawSets = exData.sets || [];
                        rpe = exData.rpe;
                        notes = exData.exerciseNotes;
                    }

                    const validSets = rawSets.filter(s => s && s.completed && Number(s.weight) > 0 && Number(s.reps) > 0);
                    if (validSets.length > 0) {
                        const weights = validSets.map(s => Number(s.weight));
                        const repsArr = validSets.map(s => Number(s.reps));
                        const maxW = Math.max(...weights);
                        const maxR = Math.max(...repsArr);
                        const totalR = repsArr.reduce((a, b) => a + b, 0);
                        const est1rms = validSets.map(s => calculate1RM(Number(s.weight), Number(s.reps)));
                        const max1RM = Math.max(...est1rms);
                        const vol = validSets.reduce((sum, s) => sum + (Number(s.weight) * Number(s.reps)), 0);

                        sessions.push({
                            date: entry.date,
                            dateStr: new Date(entry.date).toLocaleDateString(langMode === 'en' ? 'en-US' : 'it-IT', { day: '2-digit', month: 'short' }),
                            dayName: entry.dayName,
                            maxWeight: maxW,
                            maxReps: maxR,
                            totalReps: totalR,
                            estimated1RM: max1RM,
                            volume: vol,
                            setsCount: validSets.length,
                            sets: validSets,
                            rpe,
                            notes
                        });
                        break;
                    }
                }
            }
        });

        if (sessions.length === 0) return null;

        // Calculate deltas vs previous session
        for (let i = 1; i < sessions.length; i++) {
            const current = sessions[i];
            const prev = sessions[i - 1];
            current.weightDelta = Math.round((current.maxWeight - prev.maxWeight) * 10) / 10;
            current.repsDelta = current.maxReps - prev.maxReps;
            current.setsDelta = current.setsCount - prev.setsCount;
        }

        const allWeights = sessions.map(s => s.maxWeight);
        const allMaxReps = sessions.map(s => s.maxReps);
        const allSetsCounts = sessions.map(s => s.setsCount);
        const all1RMs = sessions.map(s => s.estimated1RM);
        const allVolumes = sessions.map(s => s.volume);

        const allTimeMaxWeight = Math.max(...allWeights);
        const allTimeMaxReps = Math.max(...allMaxReps);
        const allTimeMaxSets = Math.max(...allSetsCounts);
        const allTimeBest1RM = Math.max(...all1RMs);
        const totalExerciseVolume = allVolumes.reduce((a, b) => a + b, 0);

        return {
            name: targetExerciseName,
            muscle: getExerciseMuscleGroup(targetExerciseName),
            sessions,
            allTimeMaxWeight,
            allTimeMaxReps,
            allTimeMaxSets,
            allTimeBest1RM,
            totalExerciseVolume,
            totalSessionsCount: sessions.length
        };
    }, [selectedExerciseId, log, workoutPlan, langMode]);

    // Bodyweight data
    const bodyweightData = useMemo(() => {
        const points = log
            .filter(entry => entry && entry.bodyWeight && !isNaN(Number(entry.bodyWeight)) && Number(entry.bodyWeight) > 30)
            .map(entry => ({
                date: entry.date,
                name: new Date(entry.date).toLocaleDateString(langMode === 'en' ? 'en-US' : 'it-IT', { day: '2-digit', month: 'short' }),
                weight: Number(Number(entry.bodyWeight).toFixed(1))
            }))
            .sort((a, b) => a.date - b.date);

        if (points.length === 0) return null;

        const weights = points.map(p => p.weight);
        const latest = weights[weights.length - 1];
        const starting = weights[0];
        const delta = Math.round((latest - starting) * 10) / 10;
        const min = Math.min(...weights);
        const max = Math.max(...weights);

        return {
            points,
            latest,
            starting,
            delta,
            min,
            max
        };
    }, [log, langMode]);

    // Overview Chart data (daily and weekly) with Volume, Reps, and Sets
    const overviewDailyData = useMemo(() => {
        if (filteredLogs.length === 0) return [];
        const map = new Map<string, { volume: number; sets: number; reps: number }>();

        filteredLogs.forEach(entry => {
            const date = new Date(entry.date);
            date.setHours(0, 0, 0, 0);
            const dateKey = date.toISOString().split('T')[0];
            
            let current = map.get(dateKey) || { volume: 0, sets: 0, reps: 0 };
            if (entry.exercises) {
                Object.values(entry.exercises).forEach(ex => {
                    if (ex && Array.isArray(ex.sets)) {
                        ex.sets.forEach(s => {
                            if (s && s.completed && Number(s.weight) > 0 && Number(s.reps) > 0) {
                                current.sets += 1;
                                current.reps += Number(s.reps);
                                current.volume += Number(s.weight) * Number(s.reps);
                            }
                        });
                    }
                });
            }
            map.set(dateKey, current);
        });

        return Array.from(map.entries())
            .map(([date, data]) => ({
                date: new Date(date).getTime(),
                name: new Date(date).toLocaleDateString(langMode === 'en' ? 'en-US' : 'it-IT', { day: '2-digit', month: 'short' }),
                volume: Math.round(data.volume),
                sets: data.sets,
                reps: data.reps,
                avgReps: data.sets > 0 ? Math.round((data.reps / data.sets) * 10) / 10 : 0
            }))
            .sort((a, b) => a.date - b.date);
    }, [filteredLogs, langMode]);

    const overviewWeeklyData = useMemo(() => {
        if (filteredLogs.length === 0 || statsDateRange === 'week') return [];
        const map = new Map<string, { volume: number; sets: number; reps: number; workoutDays: Set<number> }>();

        filteredLogs.forEach(entry => {
            const weekStart = getWeekStart(new Date(entry.date));
            const weekKey = weekStart.toISOString().split('T')[0];

            let data = map.get(weekKey);
            if (!data) {
                data = { volume: 0, sets: 0, reps: 0, workoutDays: new Set() };
                map.set(weekKey, data);
            }
            data.workoutDays.add(new Date(entry.date).setHours(0, 0, 0, 0));

            if (entry.exercises) {
                Object.values(entry.exercises).forEach(ex => {
                    if (ex && Array.isArray(ex.sets)) {
                        ex.sets.forEach(s => {
                            if (s && s.completed && Number(s.weight) > 0 && Number(s.reps) > 0) {
                                data!.sets += 1;
                                data!.reps += Number(s.reps);
                                data!.volume += Number(s.weight) * Number(s.reps);
                            }
                        });
                    }
                });
            }
        });

        return Array.from(map.entries())
            .map(([weekStartDate, data]) => ({
                date: new Date(weekStartDate).getTime(),
                name: new Date(weekStartDate).toLocaleDateString(langMode === 'en' ? 'en-US' : 'it-IT', { month: 'short', day: 'numeric' }),
                volume: Math.round(data.volume),
                sets: data.sets,
                reps: data.reps,
                avgReps: data.sets > 0 ? Math.round((data.reps / data.sets) * 10) / 10 : 0,
                workouts: data.workoutDays.size
            }))
            .sort((a, b) => a.date - b.date);
    }, [filteredLogs, statsDateRange, langMode]);

    // Algorithmic smart insights
    const smartInsights = useMemo(() => {
        if (filteredLogs.length === 0) return null;

        let peakVolume = 0;
        let peakDayName = '';

        filteredLogs.forEach(entry => {
            const vol = calculateVolume([entry]);
            if (vol > peakVolume) {
                peakVolume = vol;
                peakDayName = entry.dayName;
            }
        });

        const exFrequency: Record<string, { name: string; count: number }> = {};
        filteredLogs.forEach(entry => {
            if (!entry.exercises) return;
            Object.keys(entry.exercises).forEach(exId => {
                const name = getExerciseDisplayName(exId, workoutPlan);
                const norm = normalizeExerciseName(name);
                if (!exFrequency[norm]) exFrequency[norm] = { name, count: 0 };
                exFrequency[norm].count++;
            });
        });
        const topEx = Object.values(exFrequency).sort((a, b) => b.count - a.count)[0];
        const topMuscle = muscleBreakdown.length > 0 ? muscleBreakdown[0] : null;

        return {
            peakVolume: Math.round(peakVolume),
            peakDayName,
            topExercise: topEx ? `${topEx.name} (${topEx.count} ${langMode === 'en' ? 'sessions' : 'sessioni'})` : null,
            dominantMuscle: topMuscle && topMuscle.percentage > 0 ? `${topMuscle.displayName} (${topMuscle.percentage}%)` : null,
            avgIntensity: aggregateStats.avgRpe > 0 ? `RPE ${aggregateStats.avgRpe} / 10` : null
        };
    }, [filteredLogs, workoutPlan, calculateVolume, muscleBreakdown, aggregateStats.avgRpe, langMode]);

    // Handle copying bilingual summary to clipboard
    const handleCopySummary = () => {
        const rangeText = t(`statistics.dateRanges.${statsDateRange === '1m' ? 'oneMonth' : statsDateRange === '3m' ? 'threeMonths' : statsDateRange === '6m' ? 'sixMonths' : statsDateRange === '1y' ? 'oneYear' : statsDateRange}`);
        const summary = `📊 ${dual('RIEPILOGO ALLENAMENTI', 'WORKOUT REPORT')} - LA SCHEDA DI GIUSEPPE
${dual('Intervallo', 'Period')}: ${rangeText}
🏋️ ${dual('Allenamenti', 'Workouts')}: ${aggregateStats.workouts} (${aggregateStats.frequencyPerWeek} ${dual('sessioni/sett.', 'sessions/wk')})
⚖️ ${dual('Volume totale', 'Total volume')}: ${formatNumber(aggregateStats.volume.sum)} kg (~${aggregateStats.tonnage} ${dual('tonnellate', 'tonnes')})
🔁 ${dual('Ripetizioni totali', 'Total reps')}: ${aggregateStats.reps.sum.toLocaleString()} (media ${aggregateStats.reps.avgPerSet} reps/serie)
🔢 ${dual('Serie totali', 'Total sets')}: ${aggregateStats.series.sum.toLocaleString()} (media ${aggregateStats.series.avgPerWorkout} serie/allenamento)
⏱️ ${dual('Tempo totale', 'Total time')}: ${formatTotalDuration(aggregateStats.time.sum, langMode)} (media ${formatAvgDuration(aggregateStats.time.avg)})
🔥 ${dual('Streak attiva', 'Active streak')}: ${streakWeeks} ${dual('settimane', 'weeks')}
${allPersonalRecords[0] ? `🏆 Record: ${allPersonalRecords[0].name} ${allPersonalRecords[0].weight} kg · ${allPersonalRecords[0].maxReps} reps` : ''}`;

        navigator.clipboard.writeText(summary).then(() => {
            setCopyNotification(dual('Riepilogo copiato negli appunti!', 'Summary copied to clipboard!'));
            setTimeout(() => setCopyNotification(null), 3500);
        }).catch(() => {});
    };

    // Filtered PR list for Trophy Room (by muscle and record type: weight or reps)
    const displayedPrList = useMemo(() => {
        let list = [...allPersonalRecords];
        if (prFilterMuscle !== 'all') {
            list = list.filter(pr => pr.muscle === prFilterMuscle);
        }
        if (prSearchTerm.trim()) {
            const term = prSearchTerm.toLowerCase();
            list = list.filter(pr => pr.name.toLowerCase().includes(term));
        }

        // Sort based on PR type
        if (prRecordType === 'reps') {
            list.sort((a, b) => b.maxReps - a.maxReps);
        } else if (prRecordType === 'volume') {
            list.sort((a, b) => b.bestSetVolume - a.bestSetVolume);
        } else {
            list.sort((a, b) => b.weight - a.weight);
        }

        return list;
    }, [allPersonalRecords, prFilterMuscle, prRecordType, prSearchTerm]);

    // Active value for Overview Chart
    const currentOverviewMetricValue = (row: any) => {
        if (overviewMetric === 'reps') return row.reps;
        if (overviewMetric === 'sets') return row.sets;
        if (overviewMetric === 'avgReps') return row.avgReps;
        return row.volume;
    };

    const overviewMetricLabel = useMemo(() => {
        if (overviewMetric === 'reps') return dual('Ripetizioni Totali', 'Total Reps');
        if (overviewMetric === 'sets') return dual('Serie Totali', 'Total Sets');
        if (overviewMetric === 'avgReps') return dual('Reps Medie per Serie', 'Avg Reps per Set');
        return dual('Volume di Carico (kg)', 'Load Volume (kg)');
    }, [overviewMetric, dual]);

    const overviewMetricColor = useMemo(() => {
        if (overviewMetric === 'reps') return '#10B981';
        if (overviewMetric === 'sets') return '#8B5CF6';
        if (overviewMetric === 'avgReps') return '#F59E0B';
        return '#8BE12F';
    }, [overviewMetric]);

    // Tooltip for overview chart
    const CustomOverviewTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div className="glass-panel p-3 border border-white/10 shadow-2xl backdrop-blur-md font-mono text-xs">
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1.5">{label}</p>
                    <p className="font-bold text-sm" style={{ color: overviewMetricColor }}>
                        {overviewMetricLabel}: {currentOverviewMetricValue(data).toLocaleString()}
                        {overviewMetric === 'volume' ? ' kg' : ''}
                    </p>
                    <div className="mt-2 pt-2 border-t border-white/5 space-y-0.5 text-[10px] text-gray-400">
                        <p>{dual('Volume', 'Volume')}: <strong className="text-white">{data.volume?.toLocaleString()} kg</strong></p>
                        <p>{dual('Ripetizioni', 'Reps')}: <strong className="text-white">{data.reps?.toLocaleString()}</strong></p>
                        <p>{dual('Serie', 'Sets')}: <strong className="text-white">{data.sets?.toLocaleString()}</strong></p>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="p-4 md:p-6 space-y-6 pb-28">
            {/* Top Bar: Title, Bilingual Toggle & Date Range Picker */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tighter uppercase">
                            {dual('Statistiche', 'Statistics')}
                        </h2>
                        {streakWeeks > 0 && (
                            <div className="flex items-center gap-1 text-xs font-mono text-brand-accent px-2 py-0.5 rounded border border-brand-accent/20 bg-brand-accent/5">
                                <Flame className="w-3.5 h-3.5 fill-brand-accent" />
                                <span className="tabular-nums font-bold">{streakWeeks}w</span>
                            </div>
                        )}
                    </div>
                    <div className="h-1 w-14 bg-brand-accent mt-1"></div>
                </div>

                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
                    {/* Bilingual Language Switcher (ITA / ENG / DUAL) */}
                    <div className="flex glass-panel p-0.5 border border-white/10 rounded-lg text-[10px] font-mono font-bold">
                        <button
                            onClick={() => { setLangMode('dual'); }}
                            className={`px-2 py-1 rounded transition-colors ${
                                langMode === 'dual' 
                                    ? 'bg-brand-accent text-white shadow-sm' 
                                    : 'text-gray-400 hover:text-white'
                            }`}
                            title="Doppia Lingua / Bilingual (ITA + ENG)"
                        >
                            ITA/ENG
                        </button>
                        <button
                            onClick={() => { setLangMode('it'); setLocale('it'); }}
                            className={`px-2 py-1 rounded transition-colors ${
                                langMode === 'it' 
                                    ? 'bg-brand-accent text-white shadow-sm' 
                                    : 'text-gray-400 hover:text-white'
                            }`}
                            title="Solo Italiano"
                        >
                            IT
                        </button>
                        <button
                            onClick={() => { setLangMode('en'); setLocale('en'); }}
                            className={`px-2 py-1 rounded transition-colors ${
                                langMode === 'en' 
                                    ? 'bg-brand-accent text-white shadow-sm' 
                                    : 'text-gray-400 hover:text-white'
                            }`}
                            title="English Only"
                        >
                            EN
                        </button>
                    </div>

                    {/* Date range picker */}
                    <div className="flex glass-panel p-1 border border-white/5 overflow-x-auto max-w-full">
                        {(['week', '1m', '3m', '6m', '1y', 'all'] as StatsDateRange[]).map(range => (
                            <button
                                key={range}
                                onClick={() => setStatsDateRange(range)}
                                className={`px-2.5 sm:px-3 py-1 rounded-md transition-all duration-200 text-[10px] font-display font-bold uppercase tracking-wider whitespace-nowrap ${
                                    statsDateRange === range 
                                        ? 'bg-brand-accent text-white shadow-[0_0_12px_rgba(139, 225, 47,0.35)]' 
                                        : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {range === 'week' ? dual('7G', '7D') :
                                 range === '1m' ? dual('1M', '1M') :
                                 range === '3m' ? dual('3M', '3M') :
                                 range === '6m' ? dual('6M', '6M') :
                                 range === '1y' ? dual('1A', '1Y') :
                                 dual('Tutto', 'All')}
                            </button>
                        ))}
                    </div>

                    {/* Copy Summary Button */}
                    <button
                        onClick={handleCopySummary}
                        className="glass-panel p-2 border border-white/10 hover:border-brand-accent/40 text-gray-400 hover:text-white transition-colors"
                        title={dual('Copia Riepilogo', 'Copy Summary')}
                        aria-label={dual('Copia Riepilogo', 'Copy Summary')}
                    >
                        <Share2 className="w-4 h-4" />
                    </button>
                </div>
            </header>

            {/* Toast notification */}
            {copyNotification && (
                <div className="fixed top-20 right-6 z-50 glass-panel bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-xs font-mono py-2.5 px-4 shadow-xl flex items-center gap-2 animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{copyNotification}</span>
                </div>
            )}

            {/* Sub-Navigation Tabs */}
            <nav className="flex items-center gap-1 border-b border-white/10 pb-2 overflow-x-auto no-scrollbar" aria-label="Statistics navigation">
                {[
                    { id: 'overview', label: dual('Panoramica', 'Overview'), icon: Activity },
                    { id: 'exercises', label: dual('Progressione Esercizi', 'Exercise Progression'), icon: Dumbbell },
                    { id: 'muscles', label: dual('Gruppi Muscolari', 'Muscle Groups'), icon: Layers },
                    { id: 'records', label: dual('Hall of Fame PR', 'Personal Records'), icon: Trophy },
                    { id: 'bodyweight', label: dual('Peso Corporeo', 'Body Weight'), icon: Scale },
                ].map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeSubTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveSubTab(tab.id as StatsSubTab)}
                            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-display font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
                                isActive 
                                    ? 'border-brand-accent text-white text-shadow-sm' 
                                    : 'border-transparent text-gray-400 hover:text-gray-200'
                            }`}
                        >
                            <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-brand-accent' : 'text-gray-500'}`} />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </nav>

            {/* TAB 1: PANORAMICA (Overview) */}
            {activeSubTab === 'overview' && (
                <div className="space-y-6 animate-fade-in">
                    {/* Period Comparison Indicator if available (Volume, Workouts, Reps & Sets) */}
                    {priorStats && (
                        <div className="glass-panel p-3 border border-white/5 flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                            <div className="flex items-center gap-2 text-gray-400">
                                <TrendingUp className="w-4 h-4 text-brand-accent" />
                                <span>{dual('vs Periodo Precedente', 'vs Previous Period')}:</span>
                            </div>
                            <div className="flex items-center gap-4 text-gray-300 flex-wrap">
                                {/* Workouts delta */}
                                <span className="flex items-center gap-1">
                                    {priorStats.workoutsDelta > 0 ? (
                                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : priorStats.workoutsDelta < 0 ? (
                                        <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                                    ) : (
                                        <Minus className="w-3.5 h-3.5 text-gray-400" />
                                    )}
                                    <strong className="text-white tabular-nums font-bold">
                                        {priorStats.workoutsDelta > 0 ? `+${priorStats.workoutsDelta}` : priorStats.workoutsDelta}
                                    </strong>
                                    <span className="text-gray-500">{dual('allenamenti', 'workouts')}</span>
                                </span>

                                {/* Reps delta */}
                                <span className="flex items-center gap-1">
                                    {priorStats.repsDelta > 0 ? (
                                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : priorStats.repsDelta < 0 ? (
                                        <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                                    ) : (
                                        <Minus className="w-3.5 h-3.5 text-gray-400" />
                                    )}
                                    <strong className="text-white tabular-nums font-bold">
                                        {priorStats.repsDelta > 0 ? `+${priorStats.repsDelta}` : priorStats.repsDelta}
                                    </strong>
                                    <span className="text-gray-500">{dual('reps', 'reps')}</span>
                                </span>

                                {/* Sets delta */}
                                <span className="flex items-center gap-1">
                                    {priorStats.setsDelta > 0 ? (
                                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : priorStats.setsDelta < 0 ? (
                                        <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                                    ) : (
                                        <Minus className="w-3.5 h-3.5 text-gray-400" />
                                    )}
                                    <strong className="text-white tabular-nums font-bold">
                                        {priorStats.setsDelta > 0 ? `+${priorStats.setsDelta}` : priorStats.setsDelta}
                                    </strong>
                                    <span className="text-gray-500">{dual('serie', 'sets')}</span>
                                </span>

                                {/* Volume delta */}
                                {priorStats.volumeDeltaPct !== null && (
                                    <span className="flex items-center gap-1">
                                        {priorStats.volumeDeltaPct > 0 ? (
                                            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                                        ) : priorStats.volumeDeltaPct < 0 ? (
                                            <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                                        ) : (
                                            <Minus className="w-3.5 h-3.5 text-gray-400" />
                                        )}
                                        <strong className="text-white tabular-nums font-bold">
                                            {priorStats.volumeDeltaPct > 0 ? `+${priorStats.volumeDeltaPct}%` : `${priorStats.volumeDeltaPct}%`}
                                        </strong>
                                        <span className="text-gray-500">{dual('volume', 'volume')}</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Main Core 4 KPI Cards: Workouts, Reps, Sets, Volume */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* Workouts */}
                        <div className="glass-panel p-4 border border-white/5 flex flex-col justify-between">
                            <div className="flex justify-between items-center text-gray-500">
                                <span className="text-[10px] font-display font-bold uppercase tracking-widest">{dual('Allenamenti', 'Workouts')}</span>
                                <Dumbbell className="w-4 h-4 text-brand-accent/70" />
                            </div>
                            <p className="text-2xl sm:text-3xl font-display font-black text-white mt-1 tracking-tighter tabular-nums">
                                {aggregateStats.workouts}
                            </p>
                            <p className="text-[10px] font-mono text-gray-400 mt-2 tracking-tight">
                                <span className="tabular-nums font-bold text-white">{aggregateStats.frequencyPerWeek}</span> {dual('sedute/sett.', 'sessions/wk')}
                            </p>
                        </div>

                        {/* Total Repetitions (Progresso Ripetizioni) */}
                        <div className="glass-panel p-4 border border-white/5 flex flex-col justify-between border-emerald-500/20">
                            <div className="flex justify-between items-center text-gray-500">
                                <span className="text-[10px] font-display font-bold uppercase tracking-widest text-emerald-400">{dual('Ripetizioni Totali', 'Total Reps')}</span>
                                <Repeat className="w-4 h-4 text-emerald-400" />
                            </div>
                            <p className="text-2xl sm:text-3xl font-display font-black text-white mt-1 tracking-tighter tabular-nums">
                                {aggregateStats.reps.sum.toLocaleString()}
                            </p>
                            <p className="text-[10px] font-mono text-emerald-400/90 mt-2 tracking-tight">
                                <span className="tabular-nums font-bold text-white">{aggregateStats.reps.avgPerSet}</span> {dual('media reps / serie', 'avg reps / set')}
                            </p>
                        </div>

                        {/* Total Sets (Progresso Serie) */}
                        <div className="glass-panel p-4 border border-white/5 flex flex-col justify-between border-purple-500/20">
                            <div className="flex justify-between items-center text-gray-500">
                                <span className="text-[10px] font-display font-bold uppercase tracking-widest text-purple-400">{dual('Serie Totali', 'Total Sets')}</span>
                                <Hash className="w-4 h-4 text-purple-400" />
                            </div>
                            <p className="text-2xl sm:text-3xl font-display font-black text-white mt-1 tracking-tighter tabular-nums">
                                {aggregateStats.series.sum.toLocaleString()}
                            </p>
                            <p className="text-[10px] font-mono text-purple-400/90 mt-2 tracking-tight">
                                <span className="tabular-nums font-bold text-white">{aggregateStats.series.avgPerWorkout}</span> {dual('serie / seduta', 'sets / session')}
                            </p>
                        </div>

                        {/* Total Volume */}
                        <div className="glass-panel p-4 border border-white/5 flex flex-col justify-between">
                            <div className="flex justify-between items-center text-gray-500">
                                <span className="text-[10px] font-display font-bold uppercase tracking-widest">{dual('Volume Totale', 'Total Volume')}</span>
                                <Scale className="w-4 h-4 text-brand-accent/70" />
                            </div>
                            <p className="text-2xl sm:text-3xl font-display font-black text-white mt-1 tracking-tighter tabular-nums">
                                {formatNumber(aggregateStats.volume.sum)} <span className="text-xs font-mono text-gray-500 font-normal">kg</span>
                            </p>
                            <p className="text-[10px] font-mono text-gray-400 mt-2 tracking-tight">
                                ~<span className="tabular-nums font-bold text-white">{aggregateStats.tonnage}</span> {dual('tonnellate', 'tonnes')}
                            </p>
                        </div>
                    </div>

                    {/* Secondary Stat Pill Row (Weight & Duration) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="glass-panel p-3 border border-white/5 flex items-center justify-between">
                            <span className="text-xs text-gray-400 font-display uppercase tracking-wider">{dual('Carico Medio / Serie', 'Avg Weight / Set')}</span>
                            <span className="text-base font-display font-bold text-white tabular-nums">
                                {aggregateStats.weight.avg} kg
                            </span>
                        </div>
                        <div className="glass-panel p-3 border border-white/5 flex items-center justify-between">
                            <span className="text-xs text-gray-400 font-display uppercase tracking-wider">{dual('Carico Massimo', 'Max Weight')}</span>
                            <span className="text-base font-display font-bold text-brand-accent tabular-nums">
                                {aggregateStats.weight.max} kg
                            </span>
                        </div>
                        <div className="glass-panel p-3 border border-white/5 flex items-center justify-between">
                            <span className="text-xs text-gray-400 font-display uppercase tracking-wider">{dual('Durata Totale', 'Total Duration')}</span>
                            <span className="text-base font-display font-bold text-white tabular-nums">
                                {formatTotalDuration(aggregateStats.time.sum, langMode)}
                            </span>
                        </div>
                    </div>

                    {/* Progression Chart: Volume, Reps, Sets, Avg Reps Switcher */}
                    <section className="glass-panel p-5 border border-white/5 space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <h3 className="text-xs font-display font-bold uppercase text-gray-400 tracking-[0.2em] flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: overviewMetricColor }}></div>
                                {dual('Andamento Progressi', 'Progress Trend')} · {overviewMetricLabel}
                            </h3>

                            {/* Metric Selector for Reps, Sets, Volume */}
                            <div className="flex glass-panel p-1 border border-white/10 text-[10px] font-display uppercase tracking-wider overflow-x-auto max-w-full">
                                <button
                                    onClick={() => setOverviewMetric('volume')}
                                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${overviewMetric === 'volume' ? 'bg-brand-accent text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Volume (kg)', 'Volume (kg)')}
                                </button>
                                <button
                                    onClick={() => setOverviewMetric('reps')}
                                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${overviewMetric === 'reps' ? 'bg-emerald-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Ripetizioni', 'Reps')}
                                </button>
                                <button
                                    onClick={() => setOverviewMetric('sets')}
                                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${overviewMetric === 'sets' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Serie', 'Sets')}
                                </button>
                                <button
                                    onClick={() => setOverviewMetric('avgReps')}
                                    className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${overviewMetric === 'avgReps' ? 'bg-amber-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Reps/Serie', 'Reps/Set')}
                                </button>
                            </div>
                        </div>

                        <div className="w-full h-72">
                            {statsDateRange === 'week' ? (
                                overviewDailyData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={overviewDailyData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="colorOverviewArea" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={overviewMetricColor} stopOpacity={0.35}/>
                                                    <stop offset="95%" stopColor={overviewMetricColor} stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `${formatNumber(Number(val))}`} />
                                            <Tooltip content={<CustomOverviewTooltip />} />
                                            <Area 
                                                type="monotone" 
                                                dataKey={overviewMetric} 
                                                stroke={overviewMetricColor} 
                                                strokeWidth={2.5} 
                                                fillOpacity={1} 
                                                fill="url(#colorOverviewArea)" 
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-64 flex flex-col items-center justify-center text-center text-gray-500">
                                        <p className="text-xs font-mono">{dual('Nessun dato per questo periodo', 'No data for this period')}</p>
                                    </div>
                                )
                            ) : (
                                overviewWeeklyData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={overviewWeeklyData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `${formatNumber(Number(val))}`} />
                                            <Tooltip content={<CustomOverviewTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
                                            <Bar 
                                                dataKey={overviewMetric} 
                                                name={overviewMetricLabel} 
                                                fill={overviewMetricColor} 
                                                radius={[3, 3, 0, 0]} 
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-64 flex flex-col items-center justify-center text-center text-gray-500">
                                        <p className="text-xs font-mono">{dual('Nessun dato per questo periodo', 'No data for this period')}</p>
                                    </div>
                                )
                            )}
                        </div>
                    </section>

                    {/* Dual Cards: Weekday Heatmap & Smart Insights */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Weekday distribution */}
                        <div className="glass-panel p-5 border border-white/5 flex flex-col justify-between">
                            <div>
                                <h3 className="text-xs font-display font-bold uppercase text-gray-400 tracking-[0.2em] flex items-center gap-2 mb-2">
                                    <Calendar className="w-3.5 h-3.5 text-brand-accent" />
                                    {dual('Frequenza Giornaliera', 'Daily Workout Frequency')}
                                </h3>
                                <p className="text-xs text-gray-500 mb-4">
                                    {dual('Distribuzione degli allenamenti durante la settimana.', 'Weekly workout frequency distribution.')}
                                </p>
                            </div>

                            <div className="grid grid-cols-7 gap-1.5 pt-2">
                                {weekdayDistribution.map((item) => {
                                    const maxCount = Math.max(1, ...weekdayDistribution.map(d => d.count));
                                    const intensity = item.count / maxCount;
                                    return (
                                        <div key={item.day} className="flex flex-col items-center">
                                            <div className="w-full h-16 rounded flex items-end justify-center p-1 bg-white/[0.02] border border-white/5 relative overflow-hidden">
                                                <div 
                                                    className="w-full bg-brand-accent/80 rounded-sm transition-all duration-500" 
                                                    style={{ height: `${Math.max(8, intensity * 100)}%`, opacity: item.count > 0 ? 0.4 + intensity * 0.6 : 0.08 }}
                                                />
                                                <span className="absolute bottom-1 font-mono text-[10px] text-white font-bold tabular-nums">
                                                    {item.count}
                                                </span>
                                            </div>
                                            <span className="text-[9px] font-display font-medium text-gray-400 mt-2 uppercase text-center truncate w-full">
                                                {item.day}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Algorithmic Smart Insights */}
                        <div className="glass-panel p-5 border border-white/5 flex flex-col justify-between">
                            <div>
                                <h3 className="text-xs font-display font-bold uppercase text-gray-400 tracking-[0.2em] flex items-center gap-2 mb-2">
                                    <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
                                    {dual('Insight Intelligenti', 'Smart Insights')}
                                </h3>
                                <p className="text-xs text-gray-500 mb-4">
                                    {dual('Analisi qualitativa della progressione e del carico.', 'Qualitative analysis of progression and load.')}
                                </p>
                            </div>

                            {smartInsights ? (
                                <div className="space-y-3 font-mono text-xs">
                                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                                        <span className="text-gray-400">{dual('Esercizio più frequente', 'Most frequent exercise')}</span>
                                        <span className="text-white font-bold text-right truncate max-w-[180px]">{smartInsights.topExercise || '—'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                                        <span className="text-gray-400">{dual('Focus muscolare dominante', 'Dominant muscle focus')}</span>
                                        <span className="text-brand-accent font-bold">{smartInsights.dominantMuscle || '—'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                                        <span className="text-gray-400">{dual('Sessione record volume', 'Peak volume session')}</span>
                                        <span className="text-white font-bold tabular-nums">
                                            {smartInsights.peakVolume > 0 ? `${formatNumber(smartInsights.peakVolume)} kg (${smartInsights.peakDayName})` : '—'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center py-2">
                                        <span className="text-gray-400">{dual('Intensità media (RPE)', 'Avg Intensity (RPE)')}</span>
                                        <span className="text-purple-400 font-bold">{smartInsights.avgIntensity || dual('Non registrato', 'Not logged')}</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-4 text-center text-xs text-gray-500">
                                    {dual('Dati insufficienti per generare insight.', 'Insufficient data to generate insights.')}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: PROGRESSIONE ESERCIZI (Exercise Progression - Reps, Sets, Weight, 1RM) */}
            {activeSubTab === 'exercises' && (
                <div className="space-y-6 animate-fade-in">
                    {/* Exercise Selector & Search */}
                    <div className="glass-panel p-4 border border-white/5 space-y-3">
                        <div className="flex flex-col sm:flex-row gap-3">
                            {/* Search filter */}
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
                                <input
                                    type="text"
                                    value={exerciseSearchTerm}
                                    onChange={(e) => setExerciseSearchTerm(e.target.value)}
                                    placeholder={dual('Cerca esercizio...', 'Search exercise...')}
                                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-accent"
                                />
                            </div>

                            {/* Select Dropdown */}
                            <select
                                value={selectedExerciseId}
                                onChange={(e) => setSelectedExerciseId(e.target.value)}
                                className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-accent min-w-[200px]"
                            >
                                {allAvailableExercises
                                    .filter(ex => !exerciseSearchTerm.trim() || ex.name.toLowerCase().includes(exerciseSearchTerm.toLowerCase()))
                                    .map(ex => {
                                        const muscleLabel = langMode === 'en' 
                                            ? MUSCLE_TRANSLATIONS[ex.muscle].en 
                                            : langMode === 'it' 
                                            ? MUSCLE_TRANSLATIONS[ex.muscle].it 
                                            : `${MUSCLE_TRANSLATIONS[ex.muscle].it}/${MUSCLE_TRANSLATIONS[ex.muscle].en}`;
                                        return (
                                            <option key={ex.id} value={ex.id}>
                                                {ex.name} ({muscleLabel})
                                            </option>
                                        );
                                    })}
                            </select>
                        </div>
                    </div>

                    {selectedExerciseData ? (
                        <>
                            {/* Exercise Overload Badges (Weight, Reps, Sets, 1RM) */}
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                {/* Max Weight */}
                                <div className="glass-panel p-3 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500 block truncate">
                                        {dual('Carico Max', 'Max Weight')}
                                    </span>
                                    <p className="text-xl sm:text-2xl font-display font-black text-brand-accent mt-1 tabular-nums">
                                        {selectedExerciseData.allTimeMaxWeight} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>

                                {/* Max Reps Record */}
                                <div className="glass-panel p-3 border border-emerald-500/20">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-emerald-400 block truncate">
                                        {dual('Record Reps', 'Max Reps')}
                                    </span>
                                    <p className="text-xl sm:text-2xl font-display font-black text-emerald-300 mt-1 tabular-nums">
                                        {selectedExerciseData.allTimeMaxReps} <span className="text-xs font-mono text-gray-500">reps</span>
                                    </p>
                                </div>

                                {/* Max Sets in Session */}
                                <div className="glass-panel p-3 border border-purple-500/20">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-purple-400 block truncate">
                                        {dual('Max Serie', 'Max Sets')}
                                    </span>
                                    <p className="text-xl sm:text-2xl font-display font-black text-purple-300 mt-1 tabular-nums">
                                        {selectedExerciseData.allTimeMaxSets} <span className="text-xs font-mono text-gray-500">serie</span>
                                    </p>
                                </div>

                                {/* Estimated 1RM */}
                                <div className="glass-panel p-3 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500 block truncate">
                                        {dual('Stima 1RM', 'Est. 1RM')}
                                    </span>
                                    <p className="text-xl sm:text-2xl font-display font-black text-white mt-1 tabular-nums">
                                        {selectedExerciseData.allTimeBest1RM} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>

                                {/* Total Exercise Volume */}
                                <div className="glass-panel p-3 border border-white/5 col-span-2 sm:col-span-1">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500 block truncate">
                                        {dual('Volume Totale', 'Total Vol')}
                                    </span>
                                    <p className="text-xl sm:text-2xl font-display font-black text-white mt-1 tabular-nums">
                                        {formatNumber(selectedExerciseData.totalExerciseVolume)} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>
                            </div>

                            {/* Progression Chart with 5-way switcher */}
                            <div className="glass-panel p-5 border border-white/5 space-y-4">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                    <div>
                                        <h3 className="text-sm font-display font-black uppercase text-white tracking-wider">
                                            {selectedExerciseData.name}
                                        </h3>
                                        <p className="text-[10px] font-mono text-gray-400">
                                            {dual('Gruppo', 'Muscle')}: <span className="text-brand-accent">{
                                                langMode === 'en' 
                                                    ? MUSCLE_TRANSLATIONS[selectedExerciseData.muscle].en 
                                                    : langMode === 'it' 
                                                    ? MUSCLE_TRANSLATIONS[selectedExerciseData.muscle].it 
                                                    : `${MUSCLE_TRANSLATIONS[selectedExerciseData.muscle].it} · ${MUSCLE_TRANSLATIONS[selectedExerciseData.muscle].en}`
                                            }</span>
                                        </p>
                                    </div>

                                    {/* 5-way Metric Switcher: Weight, Reps, Sets, 1RM, Volume */}
                                    <div className="flex glass-panel p-1 border border-white/10 text-[10px] font-display uppercase tracking-wider overflow-x-auto max-w-full">
                                        <button
                                            onClick={() => setExerciseMetric('maxWeight')}
                                            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${exerciseMetric === 'maxWeight' ? 'bg-brand-accent text-white' : 'text-gray-400 hover:text-white'}`}
                                        >
                                            {dual('Carico (kg)', 'Weight (kg)')}
                                        </button>
                                        <button
                                            onClick={() => setExerciseMetric('maxReps')}
                                            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${exerciseMetric === 'maxReps' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                        >
                                            {dual('Max Reps', 'Max Reps')}
                                        </button>
                                        <button
                                            onClick={() => setExerciseMetric('sets')}
                                            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${exerciseMetric === 'sets' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                        >
                                            {dual('Serie', 'Sets')}
                                        </button>
                                        <button
                                            onClick={() => setExerciseMetric('1rm')}
                                            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${exerciseMetric === '1rm' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                        >
                                            {dual('Stima 1RM', 'Est. 1RM')}
                                        </button>
                                        <button
                                            onClick={() => setExerciseMetric('volume')}
                                            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${exerciseMetric === 'volume' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                        >
                                            {dual('Volume', 'Volume')}
                                        </button>
                                    </div>
                                </div>

                                <div className="w-full h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart 
                                            data={selectedExerciseData.sessions} 
                                            margin={{ top: 10, right: 15, left: -10, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="dateStr" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                                            <YAxis 
                                                stroke="#6B7280" 
                                                fontSize={10} 
                                                tickLine={false} 
                                                axisLine={false} 
                                                domain={['dataMin - 1', 'dataMax + 1']}
                                                tickFormatter={(v) => {
                                                    if (exerciseMetric === 'maxReps') return `${Math.round(v)} reps`;
                                                    if (exerciseMetric === 'sets') return `${Math.round(v)} s`;
                                                    return `${Math.round(v)} kg`;
                                                }}
                                            />
                                            <Tooltip
                                                content={({ active, payload, label }) => {
                                                    if (active && payload && payload.length) {
                                                        const data = payload[0].payload;
                                                        return (
                                                            <div className="glass-panel p-3 border border-white/10 shadow-xl backdrop-blur-md font-mono text-xs space-y-1">
                                                                <p className="text-gray-400 text-[10px]">{label} · {data.dayName}</p>
                                                                <p className="text-brand-accent font-bold">
                                                                    {dual('Carico Max', 'Max Weight')}: {data.maxWeight} kg
                                                                </p>
                                                                <p className="text-emerald-400 font-bold">
                                                                    {dual('Max Reps', 'Max Reps')}: {data.maxReps} reps ({dual('totale', 'total')} {data.totalReps})
                                                                </p>
                                                                <p className="text-purple-400 font-bold">
                                                                    {dual('Serie Completate', 'Completed Sets')}: {data.setsCount} serie
                                                                </p>
                                                                <p className="text-gray-300 text-[10px]">
                                                                    {dual('1RM Stimato', 'Est. 1RM')}: {data.estimated1RM} kg · {dual('Volume', 'Vol')}: {data.volume.toLocaleString()} kg
                                                                </p>
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey={
                                                    exerciseMetric === 'maxReps' ? 'maxReps' :
                                                    exerciseMetric === 'sets' ? 'setsCount' :
                                                    exerciseMetric === '1rm' ? 'estimated1RM' :
                                                    exerciseMetric === 'volume' ? 'volume' : 'maxWeight'
                                                }
                                                stroke={
                                                    exerciseMetric === 'maxReps' ? '#10B981' :
                                                    exerciseMetric === 'sets' ? '#8B5CF6' :
                                                    exerciseMetric === '1rm' ? '#F59E0B' :
                                                    exerciseMetric === 'volume' ? '#3B82F6' : '#8BE12F'
                                                }
                                                strokeWidth={3}
                                                dot={{ 
                                                    r: 4, 
                                                    fill: exerciseMetric === 'maxReps' ? '#10B981' : exerciseMetric === 'sets' ? '#8B5CF6' : '#8BE12F', 
                                                    strokeWidth: 0 
                                                }}
                                                activeDot={{ r: 7, fill: '#FFFFFF', stroke: '#8BE12F', strokeWidth: 2 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Session Detail Log Table with progressive overload tags */}
                            <div className="glass-panel p-5 border border-white/5 space-y-3">
                                <h4 className="text-xs font-display font-bold uppercase text-gray-400 tracking-wider">
                                    {dual('Cronologia Sedute & Indicatori di Progresso', 'Session Log & Progressive Overload')}
                                </h4>
                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                    {[...selectedExerciseData.sessions].reverse().map((session, sIdx) => (
                                        <div key={sIdx} className="p-3 bg-white/[0.02] border border-white/5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-brand-accent font-bold">{session.dateStr}</span>
                                                <span className="text-gray-500">·</span>
                                                <span className="text-gray-400">{session.dayName}</span>
                                                
                                                {/* Progressive overload indicators vs previous session */}
                                                {session.repsDelta !== undefined && session.repsDelta > 0 && (
                                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-bold">
                                                        +{session.repsDelta} reps
                                                    </span>
                                                )}
                                                {session.weightDelta !== undefined && session.weightDelta > 0 && (
                                                    <span className="px-1.5 py-0.5 rounded bg-brand-accent/10 border border-brand-accent/30 text-brand-accent text-[9px] font-bold">
                                                        +{session.weightDelta} kg
                                                    </span>
                                                )}
                                                {session.setsDelta !== undefined && session.setsDelta > 0 && (
                                                    <span className="px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-400 text-[9px] font-bold">
                                                        +{session.setsDelta} {dual('serie', 'set')}
                                                    </span>
                                                )}

                                                {session.rpe && (
                                                    <span className="text-purple-400 text-[10px]">RPE {session.rpe}</span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-3 flex-wrap">
                                                <div className="text-gray-300">
                                                    {session.sets.map((s, idx) => (
                                                        <span key={idx} className="mr-2 text-gray-400">
                                                            <strong className="text-white font-medium">{s.weight}kg</strong>×{s.reps}
                                                        </span>
                                                    ))}
                                                </div>
                                                <span className="text-brand-accent font-bold tabular-nums">
                                                    1RM: {session.estimated1RM} kg
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="glass-panel p-10 text-center border border-white/5">
                            <p className="text-xs font-mono text-gray-400 uppercase tracking-widest">
                                {dual('Nessuna sessione registrata per questo esercizio.', 'No logged sessions for this exercise yet.')}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: GRUPPI MUSCOLARI (Muscle Groups - Sets, Reps & Volume) */}
            {activeSubTab === 'muscles' && (
                <div className="space-y-6 animate-fade-in">
                    <div className="glass-panel p-4 border border-white/5">
                        <h3 className="text-xs font-display font-bold uppercase text-gray-400 tracking-[0.2em] flex items-center gap-2 mb-2">
                            <Layers className="w-3.5 h-3.5 text-brand-accent" />
                            {dual('Ripartizione per Gruppo Muscolare', 'Muscle Group Distribution')}
                        </h3>
                        <p className="text-xs text-gray-400">
                            {dual(
                                'Volume di carico (kg), serie completate e totale ripetizioni per ciascun distretto muscolare.',
                                'Load volume (kg), completed sets, and total repetitions for each muscle group.'
                            )}
                        </p>
                    </div>

                    {/* Muscle cards list with Volume, Sets, and Reps */}
                    <div className="space-y-3">
                        {muscleBreakdown.map((item) => (
                            <div key={item.muscle} className="glass-panel p-4 border border-white/5 space-y-2">
                                <div className="flex justify-between items-center text-xs font-display font-bold uppercase flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></div>
                                        <span className="text-white">{item.displayName}</span>
                                    </div>
                                    <div className="flex items-center gap-3 font-mono text-xs">
                                        <span className="text-purple-400 font-bold">{item.sets} {dual('serie', 'sets')}</span>
                                        <span className="text-gray-600">·</span>
                                        <span className="text-emerald-400 font-bold">{item.reps.toLocaleString()} {dual('reps', 'reps')}</span>
                                        <span className="text-gray-600">·</span>
                                        <span className="text-white font-bold tabular-nums">{formatNumber(item.volume)} kg</span>
                                        <span className="text-brand-accent font-bold tabular-nums">({item.percentage}%)</span>
                                    </div>
                                </div>

                                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                                    <div 
                                        className="h-full rounded-full transition-all duration-500" 
                                        style={{ 
                                            width: `${item.percentage}%`, 
                                            backgroundColor: item.color 
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Comparative Horizontal Bar Chart */}
                    <div className="glass-panel p-5 border border-white/5 space-y-3">
                        <h4 className="text-xs font-display font-bold uppercase text-gray-400 tracking-wider">
                            {dual('Confronto Volume di Carico (kg)', 'Load Volume Comparison (kg)')}
                        </h4>
                        <div className="w-full h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={muscleBreakdown}
                                    layout="vertical"
                                    margin={{ top: 10, right: 30, left: 30, bottom: 0 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                                    <XAxis type="number" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${formatNumber(Number(v))}`} />
                                    <YAxis type="category" dataKey="displayName" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                const d = payload[0].payload;
                                                return (
                                                    <div className="glass-panel p-2.5 border border-white/10 text-xs font-mono">
                                                        <p className="text-white font-bold">{d.displayName}</p>
                                                        <p className="text-brand-accent">{d.volume.toLocaleString()} kg ({d.percentage}%)</p>
                                                        <p className="text-purple-400">{d.sets} {dual('serie', 'sets')} · {d.reps} {dual('reps', 'reps')}</p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Bar dataKey="volume" radius={[0, 4, 4, 0]}>
                                        {muscleBreakdown.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 4: HALL OF FAME PR (Personal Records - Weight, Reps, Volume) */}
            {activeSubTab === 'records' && (
                <div className="space-y-6 animate-fade-in">
                    {/* Header and filters */}
                    <div className="glass-panel p-4 border border-white/5 space-y-3">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <div className="relative flex-1 w-full">
                                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
                                <input
                                    type="text"
                                    value={prSearchTerm}
                                    onChange={(e) => setPrSearchTerm(e.target.value)}
                                    placeholder={dual('Cerca tra i tuoi PR...', 'Search personal records...')}
                                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-accent"
                                />
                            </div>

                            {/* Sort / Filter by Record Type: Weight, Reps, Volume */}
                            <div className="flex items-center gap-1 glass-panel p-1 border border-white/10 text-[10px] font-display uppercase tracking-wider">
                                <button
                                    onClick={() => setPrRecordType('all')}
                                    className={`px-2.5 py-1 rounded transition-colors ${prRecordType === 'all' ? 'bg-brand-accent text-white' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Tutti', 'All')}
                                </button>
                                <button
                                    onClick={() => setPrRecordType('weight')}
                                    className={`px-2.5 py-1 rounded transition-colors ${prRecordType === 'weight' ? 'bg-brand-accent text-white' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Peso Max', 'Max Weight')}
                                </button>
                                <button
                                    onClick={() => setPrRecordType('reps')}
                                    className={`px-2.5 py-1 rounded transition-colors ${prRecordType === 'reps' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {dual('Max Reps', 'Max Reps')}
                                </button>
                            </div>
                        </div>

                        {/* Muscle category filter */}
                        <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1">
                            {['all', 'Petto', 'Dorso', 'Gambe', 'Spalle', 'Braccia', 'Polpacci & Core'].map(muscle => {
                                const label = muscle === 'all' 
                                    ? dual('Tutti i muscoli', 'All muscles')
                                    : langMode === 'en'
                                    ? MUSCLE_TRANSLATIONS[muscle as MuscleGroupCategory].en
                                    : langMode === 'it'
                                    ? MUSCLE_TRANSLATIONS[muscle as MuscleGroupCategory].it
                                    : `${MUSCLE_TRANSLATIONS[muscle as MuscleGroupCategory].it}/${MUSCLE_TRANSLATIONS[muscle as MuscleGroupCategory].en}`;
                                
                                return (
                                    <button
                                        key={muscle}
                                        onClick={() => setPrFilterMuscle(muscle)}
                                        className={`px-2.5 py-1 text-[10px] font-display font-bold uppercase rounded-md transition-all whitespace-nowrap ${
                                            prFilterMuscle === muscle 
                                                ? 'bg-brand-accent text-white' 
                                                : 'text-gray-400 hover:text-white bg-white/5'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* PR Grid */}
                    {displayedPrList.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {displayedPrList.map((pr) => {
                                const muscleLabel = langMode === 'en'
                                    ? MUSCLE_TRANSLATIONS[pr.muscle].en
                                    : langMode === 'it'
                                    ? MUSCLE_TRANSLATIONS[pr.muscle].it
                                    : `${MUSCLE_TRANSLATIONS[pr.muscle].it} · ${MUSCLE_TRANSLATIONS[pr.muscle].en}`;

                                return (
                                    <div 
                                        key={pr.name}
                                        className="glass-panel p-4 border border-white/5 relative overflow-hidden group hover:border-brand-accent/40 transition-all"
                                    >
                                        {/* Recent PR tag */}
                                        {pr.isRecent === 1 && (
                                            <div className="absolute top-2 right-2 flex items-center gap-1 text-[9px] font-mono text-brand-accent font-bold px-1.5 py-0.5 rounded bg-brand-accent/10 border border-brand-accent/30 animate-pulse">
                                                <Award className="w-3 h-3" />
                                                <span>{dual('Nuovo PR!', 'New PR!')}</span>
                                            </div>
                                        )}

                                        <div className="pr-12">
                                            <span className="text-[10px] font-display font-bold uppercase tracking-widest text-gray-500 block truncate">
                                                {muscleLabel}
                                            </span>
                                            <h4 className="text-sm font-display font-black text-white uppercase tracking-tight mt-0.5 line-clamp-1">
                                                {pr.name}
                                            </h4>
                                        </div>

                                        {/* Weight & Reps Highlights */}
                                        <div className="mt-3 flex items-baseline justify-between">
                                            <div>
                                                <span className="text-xs text-gray-500 block font-mono">{dual('Carico Max', 'Max Weight')}</span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-3xl font-display font-black text-white tracking-tighter tabular-nums">
                                                        {pr.weight}
                                                    </span>
                                                    <span className="text-xs font-mono text-gray-400">kg</span>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <span className="text-xs text-emerald-400/80 block font-mono">{dual('Record Reps', 'Max Reps')}</span>
                                                <div className="flex items-baseline gap-1 justify-end">
                                                    <span className="text-2xl font-display font-black text-emerald-400 tracking-tighter tabular-nums">
                                                        {pr.maxReps}
                                                    </span>
                                                    <span className="text-xs font-mono text-gray-400">reps</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-gray-400">
                                            <span>
                                                {dual('1RM', '1RM')}: <strong className="text-brand-accent">{pr.estimated1RM} kg</strong>
                                            </span>
                                            <span>
                                                {new Date(pr.date).toLocaleDateString(langMode === 'en' ? 'en-US' : 'it-IT', { day: '2-digit', month: 'short', year: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="glass-panel p-12 text-center border border-white/5">
                            <Trophy className="w-10 h-10 text-gray-600 mx-auto mb-2 opacity-50" />
                            <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">
                                {dual('Nessun record trovato per questo filtro.', 'No records found for this filter.')}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 5: PESO CORPOREO (Body Weight Trend) */}
            {activeSubTab === 'bodyweight' && (
                <div className="space-y-6 animate-fade-in">
                    {bodyweightData ? (
                        <>
                            {/* Summary Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="glass-panel p-4 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500">{dual('Ultimo Peso', 'Latest Weight')}</span>
                                    <p className="text-2xl font-display font-black text-white mt-1 tabular-nums">
                                        {bodyweightData.latest} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>

                                <div className="glass-panel p-4 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500">{dual('Peso Iniziale', 'Starting Weight')}</span>
                                    <p className="text-2xl font-display font-black text-gray-300 mt-1 tabular-nums">
                                        {bodyweightData.starting} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>

                                <div className="glass-panel p-4 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500">{dual('Variazione Netta', 'Net Change')}</span>
                                    <p className={`text-2xl font-display font-black mt-1 tabular-nums ${bodyweightData.delta > 0 ? 'text-brand-accent' : bodyweightData.delta < 0 ? 'text-emerald-400' : 'text-gray-300'}`}>
                                        {bodyweightData.delta > 0 ? `+${bodyweightData.delta}` : bodyweightData.delta} <span className="text-xs font-mono text-gray-500">kg</span>
                                    </p>
                                </div>

                                <div className="glass-panel p-4 border border-white/5">
                                    <span className="text-[10px] font-display uppercase tracking-widest text-gray-500">{dual('Minimo / Massimo', 'Min / Max')}</span>
                                    <p className="text-sm font-mono text-gray-300 mt-2 tabular-nums">
                                        {bodyweightData.min} kg — {bodyweightData.max} kg
                                    </p>
                                </div>
                            </div>

                            {/* Weight trend chart */}
                            <div className="glass-panel p-5 border border-white/5 space-y-3">
                                <h3 className="text-xs font-display font-bold uppercase text-gray-400 tracking-[0.2em] flex items-center gap-2">
                                    <Scale className="w-3.5 h-3.5 text-brand-accent" />
                                    {dual('Andamento Peso Corporeo', 'Body Weight Trend')}
                                </h3>

                                <div className="w-full h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={bodyweightData.points} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#6B7280" fontSize={10} tickLine={false} axisLine={false} />
                                            <YAxis 
                                                stroke="#6B7280" 
                                                fontSize={10} 
                                                tickLine={false} 
                                                axisLine={false} 
                                                domain={['dataMin - 1', 'dataMax + 1']}
                                                tickFormatter={(v) => `${Number(v).toFixed(0)} kg`}
                                            />
                                            <Tooltip
                                                content={({ active, payload, label }) => {
                                                    if (active && payload && payload.length) {
                                                        return (
                                                            <div className="glass-panel p-2.5 border border-white/10 font-mono text-xs">
                                                                <p className="text-gray-400 text-[10px]">{label}</p>
                                                                <p className="text-white font-bold">{payload[0].value} kg</p>
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                }}
                                            />
                                            <Line 
                                                type="monotone" 
                                                dataKey="weight" 
                                                stroke="#10B981" 
                                                strokeWidth={2.5} 
                                                dot={{ r: 4, fill: '#10B981' }} 
                                                activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#10B981' }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="glass-panel p-8 border border-white/5 text-center space-y-3">
                            <Scale className="w-10 h-10 text-gray-600 mx-auto opacity-50" />
                            <h3 className="text-sm font-display font-bold uppercase text-white tracking-wider">
                                {dual('Nessun peso corporeo registrato', 'No body weight entries recorded')}
                            </h3>
                            <p className="text-xs text-gray-400 max-w-md mx-auto">
                                {dual(
                                    'Registra il tuo peso mattutino o post-allenamento nella schermata di allenamento per tracciare i tuoi progressi di composizione corporea!',
                                    'Log your morning or post-workout body weight during your sessions to track body recomposition progress!'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default StatisticsView;


export type DayName = 'Lunedì' | 'Martedì' | 'Mercoledì' | 'Giovedì' | 'Venerdì' | 'Sabato';
export type NutritionalDayName = 'LUNEDÌ' | 'MARTEDÌ' | 'MERCOLEDÌ' | 'GIOVEDÌ' | 'VENERDÌ' | 'SABATO' | 'DOMENICA';
export type FullDayName = 'Lunedì' | 'Martedì' | 'Mercoledì' | 'Giovedì' | 'Venerdì' | 'Sabato' | 'Domenica';
export type Tab = 'home' | 'stats' | 'nutrition' | 'history' | 'settings';


export interface Exercise {
  id: string;
  name: string;
  displayName?: string; // e.g., "French Press (EZ bar o Manubri)"
  variations?: string[]; // e.g., ['EZ bar', 'Manubri']
  sets: number;
  reps: string;
  rest: string;
  focus: string;
  icon?: string; // This will now hold an SVG string
  description?: string;
  muscles?: string[];
}

export interface WorkoutDayPlan {
  dayName: DayName;
  title: string;
  focus: string;
  exercises: Exercise[];
}

export interface SetLog {
  reps: number | string;
  weight: number | string;
  completed: boolean;
}

export interface ExerciseLog {
  sets: SetLog[];
  selectedVariation?: string;
  rpe?: number | string;
  exerciseNotes?: string;
}

export interface WorkoutLogEntry {
  date: number; // Using timestamp for easy sorting/filtering
  dayName: DayName;
  exercises: {
    [exerciseId: string]: ExerciseLog;
  };
  notes?: string;
  duration?: number; // in seconds
  bodyWeight?: number | string;
  aiAnalysis?: string; // Cache the AI analysis result
}

export interface Goal {
  id: string;
  title: string;
  currentValue: number;
  targetValue: number;
}

export interface ReminderSettings {
  enabled: boolean;
  times: {
    [key in DayName]?: string;
  }
}

export interface DashboardSections {
  stats: boolean;
  goals: boolean;
  startWorkout: boolean;
  history: boolean;
  progressChart: boolean;
  reminders: boolean;
}

export interface NutritionalPlanEntry {
  dayKey: NutritionalDayName;
  dayType: 'ON' | 'OFF' | 'RIPOSO';
  activity: string;
  breakfast?: string;
  lunch: string;
  dinner: string;
  snack?: string;
}

export interface WeeklyScheduleEntry {
  day: FullDayName;
  weights: string;
  focus: string;
  cardio: string;
}

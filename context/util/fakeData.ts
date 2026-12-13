import { WorkoutDayPlan, WorkoutLogEntry, SetLog, DayName, ExerciseLog } from '../../types';

const getDayNameFromNumber = (day: number): DayName | null => {
  // 0=Domenica, 1=Lunedì, 2=Martedì, 3=Mercoledì, 4=Giovedì, 5=Venerdì, 6=Sabato
  switch (day) {
    case 1: return 'Lunedì';
    case 2: return 'Martedì';
    case 3: return 'Mercoledì';
    case 4: return 'Giovedì';
    case 5: return 'Venerdì';
    case 6: return 'Sabato';
    default: return null;
  }
};

export const generateFakeLogs = (plan: WorkoutDayPlan[]): WorkoutLogEntry[] => {
  const logs: WorkoutLogEntry[] = [];
  const today = new Date();
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(today.getDate() - 90);

  for (let d = new Date(ninetyDaysAgo); d <= today; d.setDate(d.getDate() + 1)) {
    const dayName = getDayNameFromNumber(d.getDay());
    if (dayName) {
      const workoutPlanForDay = plan.find(p => p.dayName === dayName);
      if (workoutPlanForDay) {
        const date = new Date(d);
        date.setHours(0, 0, 0, 0);
        const timestamp = date.getTime();
        
        const daysSinceStart = (timestamp - ninetyDaysAgo.getTime()) / (1000 * 3600 * 24);

        const exercises: { [exerciseId: string]: ExerciseLog } = {};

        workoutPlanForDay.exercises.forEach(ex => {
          const sets: SetLog[] = [];
          const baseWeight = Math.random() * 20 + 10; // Peso base tra 10 e 30 kg
          
          for (let i = 0; i < ex.sets; i++) {
            const repsRangeMatch = ex.reps.match(/(\d+)\s*[-–]\s*(\d+)/);
            const singleRepMatch = ex.reps.match(/(\d+)/);
            const minReps = repsRangeMatch ? parseInt(repsRangeMatch[1], 10) : (singleRepMatch ? parseInt(singleRepMatch[1], 10) : 8);
            const maxReps = repsRangeMatch ? parseInt(repsRangeMatch[2], 10) : minReps;
            
            const reps = Math.floor(Math.random() * (maxReps - minReps + 1)) + minReps;
            
            // Peso che aumenta lentamente nel tempo, con un po' di casualità
            const weight = parseFloat((baseWeight + (daysSinceStart * 0.15) + (Math.random() - 0.5) * 2.5).toFixed(2));

            sets.push({
              reps,
              weight: Math.max(2.5, weight), // Peso minimo di 2.5kg
              completed: true,
            });
          }
          exercises[ex.id] = { sets };
        });

        logs.push({
          date: timestamp,
          dayName: dayName,
          exercises,
          notes: `Sessione generata automaticamente il ${d.toLocaleDateString('it-IT')}.`,
          duration: Math.floor(Math.random() * (75 - 45 + 1) + 45) * 60, // Durata tra 45 e 75 minuti in secondi
        });
      }
    }
  }

  return logs;
};

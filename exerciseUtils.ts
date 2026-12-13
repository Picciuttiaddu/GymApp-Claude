import { Exercise, WorkoutLogEntry, WorkoutDayPlan, SetLog, DayName, ExerciseLog } from './types';
import { GREEN_THEORY_PLAN } from './constants';

/**
 * Normalizza il nome di un esercizio per confrontarlo in modo univoco tra giorni diversi
 * (es. "Chest press" -> "chest press", "Lat machine neutra" -> "lat machine neutra")
 */
export const normalizeExerciseName = (name?: string): string => {
  if (!name) return '';
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
};

/**
 * Mappa di fallback per ID noti verso nomi puliti
 */
const KNOWN_EXERCISE_NAMES: Record<string, string> = {
  // Green Theory Plan (2027-2028)
  lat_machine_neutra_ua: 'Lat machine neutra',
  rematore_a_t_ua: 'Rematore a T',
  chest_press_ua: 'Chest press',
  panca_inclinata_ua: 'Panca inclinata',
  alzate_laterali_ua: 'Alzate laterali',
  reverse_pec_deck_ua: 'Reverse pec deck',
  curl_ua: 'Curl',
  push_down_ua: 'Push down',
  hack_squat_la: 'Hack squat',
  leg_press_la: 'Leg press',
  leg_extension_la: 'Leg extension',
  leg_curl_seduto_la: 'Leg curl da seduto',
  adductor_la: 'Adductor',
  calf_la: 'Calf',
  rematore_petto_appoggiato_ub: 'Rematore petto appoggiato',
  lat_machine_larga_ub: 'Lat machine larga',
  chest_press_ub: 'Chest press',
  croci_ub: 'Croci',
  spinte_in_alto_ub: 'Spinte in alto',
  alzate_laterali_ub: 'Alzate laterali',
  reverse_pec_deck_ub: 'Reverse pec deck',
  curl_martello_ub: 'Curl martello',
  french_press_ub: 'French press (manubri o corda)',
  push_down_ub: 'Push down',
  hack_squat_lb: 'Hack squat',
  hip_thrust_lb: 'Hip thrust',
  leg_extension_lb: 'Leg extension',
  leg_curl_lb: 'Leg curl',
  stacco_rumeno_leggero_lb: 'Stacco rumeno leggero',
  // Legacy IDs for historical log display
  lat_machine_presa_neutra_ua: 'Lat machine presa neutra',
  lat_machine_presa_neutra_ub: 'Lat machine presa neutra',
  panca_inclinata_manubri_ua: 'Panca inclinata manubri',
  rematore_macchina_supportato_ua: 'Rematore macchina con petto supportato',
  rematore_macchina_ub: 'Rematore macchina',
  curl_manubri_ua: 'Curl manubri',
  curl_ez_ub: 'Curl EZ',
  pushdown_ua: 'Pushdown',
  pushdown_ub: 'Pushdown',
  croci_cavi_ub: 'Croci ai cavi',
  hack_squat_o_leg_press_lb: 'Hack squat o leg press',
  leg_curl_la: 'Leg curl',
  leg_curl_seduto_lb: 'Leg curl seduto',
  calf_raise_la: 'Calf raise',
  calf_raise_lb: 'Calf raise',
};

/**
 * Recupera il nome display dell'esercizio a partire da ID e dai piani di allenamento
 */
export const getExerciseDisplayName = (
  exerciseId: string,
  workoutPlan: WorkoutDayPlan[] = []
): string => {
  // 1. Cerca nel piano attuale
  for (const day of workoutPlan) {
    const found = day.exercises?.find(ex => ex.id === exerciseId);
    if (found?.name) return found.name;
  }

  // 2. Cerca nel piano ufficiale Green Theory
  for (const day of GREEN_THEORY_PLAN) {
    const found = day.exercises?.find(ex => ex.id === exerciseId);
    if (found?.name) return found.name;
  }

  // 3. Mappa fissa conosciuta
  if (KNOWN_EXERCISE_NAMES[exerciseId]) {
    return KNOWN_EXERCISE_NAMES[exerciseId];
  }

  // 4. Fallback formattando l'ID
  return exerciseId
    .replace(/_[uUlL][a-bA-B]$/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
};

/**
 * Verifica se una chiave di esercizio in una entry corrisponde all'esercizio target
 */
export const isExerciseMatch = (
  targetExercise: Exercise,
  candidateExId: string,
  workoutPlan: WorkoutDayPlan[] = []
): boolean => {
  // Corrispondenza ID diretta
  if (candidateExId === targetExercise.id) return true;

  const targetNorm = normalizeExerciseName(targetExercise.name);
  if (!targetNorm) return false;

  // Cerca il nome associato all'ID candidato
  const candidateName = getExerciseDisplayName(candidateExId, workoutPlan);
  const candidateNorm = normalizeExerciseName(candidateName);

  if (candidateNorm === targetNorm) return true;

  // Heuristic per ID con suffisso (es. chest_press_ua, chest_press_ub -> chest press)
  const strippedIdNorm = normalizeExerciseName(
    candidateExId.replace(/_[uUlL][a-bA-B]$/, '').replace(/_/g, ' ')
  );
  if (strippedIdNorm === targetNorm) return true;

  return false;
};

export interface ExerciseHistoryRecord {
  date: number;
  dayName: DayName;
  sets: SetLog[];
  selectedVariation?: string;
  rpe?: number | string;
  exerciseNotes?: string;
  matchedExerciseId: string;
}

/**
 * Raccoglie tutti i dati storici completati per un dato esercizio,
 * unificando le sessioni ripetute in giorni diversi (es. Martedì e Venerdì).
 */
export const getExerciseHistoricalRecords = (
  exercise: Exercise,
  fullHistory: WorkoutLogEntry[] = [],
  workoutPlan: WorkoutDayPlan[] = [],
  excludeCurrentWorkout?: { date: number; dayName: DayName }
): ExerciseHistoryRecord[] => {
  const records: ExerciseHistoryRecord[] = [];

  for (const entry of fullHistory) {
    if (!entry || typeof entry.date !== 'number' || !entry.exercises) continue;

    // Se stiamo visualizzando la sessione odierna in corso, escludiamola per non mostrare
    // la sessione attuale come "Ultima volta" di se stessa.
    if (
      excludeCurrentWorkout &&
      entry.date === excludeCurrentWorkout.date &&
      entry.dayName === excludeCurrentWorkout.dayName
    ) {
      continue;
    }

    // Cerchiamo tutte le chiavi nell'entry che corrispondono a questo esercizio
    for (const [candidateId, exData] of Object.entries(entry.exercises)) {
      if (!isExerciseMatch(exercise, candidateId, workoutPlan)) continue;

      const data = exData as ExerciseLog | SetLog[];
      let rawSets: SetLog[] = [];
      let selectedVariation: string | undefined;
      let rpe: number | string | undefined;
      let exerciseNotes: string | undefined;

      if (Array.isArray(data)) {
        rawSets = data;
      } else if (data && typeof data === 'object') {
        rawSets = Array.isArray(data.sets) ? data.sets : [];
        selectedVariation = data.selectedVariation;
        rpe = data.rpe;
        exerciseNotes = data.exerciseNotes;
      }

      // Consideriamo valido se c'è almeno una serie completata con peso o reps
      const hasCompletedSets = rawSets.some(
        s => s && s.completed && (Number(s.weight) > 0 || Number(s.reps) > 0)
      );

      if (hasCompletedSets) {
        records.push({
          date: entry.date,
          dayName: entry.dayName,
          sets: rawSets,
          selectedVariation,
          rpe,
          exerciseNotes,
          matchedExerciseId: candidateId,
        });
        // Se abbiamo trovato il match in questa entry, passiamo alla prossima entry
        break;
      }
    }
  }

  // Ordiniamo cronologicamente dal più vecchio al più recente
  return records.sort((a, b) => a.date - b.date);
};

export interface LastPerformanceInfo {
  sets: SetLog[];
  date: number;
  dayName: DayName;
  selectedVariation?: string;
  dateFormatted?: string;
}

/**
 * Restituisce l'ultima prestazione registrata (anche da un altro giorno della settimana)
 */
export const getLastPerformanceInfo = (
  records: ExerciseHistoryRecord[],
  selectedVariation?: string
): LastPerformanceInfo | null => {
  if (!records || records.length === 0) return null;

  // Se è specificata una variante, cerca prima fra le sessioni con quella variante
  if (selectedVariation) {
    const matchingVariation = records.filter(
      r => !r.selectedVariation || r.selectedVariation === selectedVariation
    );
    if (matchingVariation.length > 0) {
      const last = matchingVariation[matchingVariation.length - 1];
      return {
        sets: last.sets,
        date: last.date,
        dayName: last.dayName,
        selectedVariation: last.selectedVariation,
      };
    }
  }

  const last = records[records.length - 1];
  return {
    sets: last.sets,
    date: last.date,
    dayName: last.dayName,
    selectedVariation: last.selectedVariation,
  };
};

export type MuscleGroupCategory = 'Petto' | 'Dorso' | 'Gambe' | 'Spalle' | 'Braccia' | 'Polpacci & Core';

/**
 * Calcola la stima del massimale (1RM) con la formula di Epley: peso * (1 + reps / 30)
 */
export const calculate1RM = (weight: number, reps: number): number => {
  if (!weight || weight <= 0 || !reps || reps <= 0) return 0;
  if (reps === 1) return weight;
  const epley = weight * (1 + reps / 30);
  return Math.round(epley * 10) / 10;
};

/**
 * Categorizza un esercizio nel gruppo muscolare primario
 */
export const getExerciseMuscleGroup = (nameOrId?: string): MuscleGroupCategory => {
  if (!nameOrId) return 'Petto';
  const clean = normalizeExerciseName(nameOrId);

  // Polpacci / Core
  if (
    clean.includes('calf') ||
    clean.includes('polpacci') ||
    clean.includes('crunch') ||
    clean.includes('plank') ||
    clean.includes('addom') ||
    clean.includes('core')
  ) {
    return 'Polpacci & Core';
  }

  // Gambe / Quadricipiti / Femorali / Glutei
  if (
    clean.includes('squat') ||
    (clean.includes('press') && clean.includes('leg')) ||
    clean.includes('leg') ||
    clean.includes('extension') ||
    clean.includes('femorali') ||
    clean.includes('quadricipit') ||
    clean.includes('affondi') ||
    clean.includes('lunge') ||
    clean.includes('hip thrust') ||
    clean.includes('hack') ||
    clean.includes('adductor') ||
    clean.includes('abductor') ||
    clean.includes('stacco rumeno') ||
    clean.includes('multipower') ||
    clean.includes('pressa 45')
  ) {
    return 'Gambe';
  }

  // Spalle / Deltoidi
  if (
    clean.includes('alzate') ||
    clean.includes('shoulder') ||
    clean.includes('spall') ||
    clean.includes('deltoid') ||
    clean.includes('military') ||
    clean.includes('lento') ||
    clean.includes('face pull') ||
    clean.includes('reverse pec') ||
    clean.includes('spinte in alto')
  ) {
    return 'Spalle';
  }

  // Dorso / Schiena
  if (
    clean.includes('lat') ||
    clean.includes('rematore') ||
    clean.includes('row') ||
    clean.includes('pulldown') ||
    clean.includes('pulley') ||
    clean.includes('trazioni') ||
    clean.includes('chin up') ||
    clean.includes('pull up') ||
    clean.includes('stacco') ||
    clean.includes('deadlift')
  ) {
    return 'Dorso';
  }

  // Braccia (Bicipiti & Tricipiti)
  if (
    clean.includes('curl') ||
    clean.includes('pushdown') ||
    clean.includes('push down') ||
    clean.includes('french') ||
    clean.includes('bicipit') ||
    clean.includes('tricipit') ||
    clean.includes('bracc') ||
    clean.includes('martello') ||
    clean.includes('hammer') ||
    clean.includes('tricep') ||
    clean.includes('bicep')
  ) {
    return 'Braccia';
  }

  // Petto / Pettorali (default fallback)
  return 'Petto';
};

import { AppState, SetEntry, WorkoutEntry } from '../types';
import {
  calculateBestEst1RMKg,
  calculateTopSet,
  calculateTotalVolumeKg,
  localDateISO,
} from '../utils/calculations';

function buildWorkout(
  id: string,
  offsetDays: number,
  category: 'compound' | 'accessory',
  exerciseName: string,
  sets: Array<{ reps: number; weightKg: number }>,
  bwKg: number,
  notes?: string
): WorkoutEntry {
  const setEntries: SetEntry[] = sets.map((s, idx) => ({
    id: `${id}_s${idx + 1}`,
    reps: s.reps,
    weightKg: s.weightKg,
  }));
  return {
    id,
    date: localDateISO(offsetDays),
    category,
    exerciseName,
    sets: setEntries,
    totalVolumeKg: calculateTotalVolumeKg(setEntries),
    topWeightKg: calculateTopSet(setEntries).weightKg,
    est1RMKg: calculateBestEst1RMKg(setEntries),
    bodyWeightKgAtLog: bwKg,
    notes,
    createdAt: Date.now() + offsetDays * 86_400_000,
  };
}

export function createSeedState(): AppState {
  const bodyWeights = [
    { date: localDateISO(-13), weightKg: 81.4, updatedAt: Date.now() - 13 * 86400000 },
    { date: localDateISO(-11), weightKg: 81.1, updatedAt: Date.now() - 11 * 86400000 },
    { date: localDateISO(-9), weightKg: 80.9, updatedAt: Date.now() - 9 * 86400000 },
    { date: localDateISO(-7), weightKg: 80.6, updatedAt: Date.now() - 7 * 86400000 },
    { date: localDateISO(-5), weightKg: 80.4, updatedAt: Date.now() - 5 * 86400000 },
    { date: localDateISO(-3), weightKg: 80.2, updatedAt: Date.now() - 3 * 86400000 },
    { date: localDateISO(-2), weightKg: 80.1, updatedAt: Date.now() - 2 * 86400000 },
    { date: localDateISO(-1), weightKg: 79.9, updatedAt: Date.now() - 1 * 86400000 },
    { date: localDateISO(0), weightKg: 79.8, note: 'Morning fasted weigh-in', updatedAt: Date.now() },
  ];

  const workouts: WorkoutEntry[] = [
    // Today (0)
    buildWorkout('w_t1', 0, 'compound', 'Back Squat', [
      { reps: 5, weightKg: 100 },
      { reps: 5, weightKg: 110 },
      { reps: 5, weightKg: 115 },
      { reps: 5, weightKg: 115 },
    ], 79.8, 'Deep pause feel, solid bracing'),
    buildWorkout('w_t2', 0, 'compound', 'Power Clean', [
      { reps: 3, weightKg: 70 },
      { reps: 3, weightKg: 75 },
      { reps: 3, weightKg: 77.5 },
      { reps: 2, weightKg: 80 },
    ], 79.8, 'Crisp triple extension'),
    buildWorkout('w_t3', 0, 'accessory', 'Hanging Leg Raise', [
      { reps: 12, weightKg: 10 },
      { reps: 12, weightKg: 10 },
      { reps: 10, weightKg: 10 },
    ], 79.8),

    // 2 days ago
    buildWorkout('w_2a', -2, 'compound', 'Deadlift', [
      { reps: 5, weightKg: 120 },
      { reps: 4, weightKg: 135 },
      { reps: 3, weightKg: 145 },
      { reps: 2, weightKg: 152.5 },
    ], 80.1, 'New top double — belt on last two sets'),
    buildWorkout('w_2b', -2, 'compound', 'Front Squat', [
      { reps: 5, weightKg: 80 },
      { reps: 5, weightKg: 85 },
      { reps: 5, weightKg: 87.5 },
    ], 80.1),
    buildWorkout('w_2c', -2, 'accessory', 'Nordic Hamstring Curl', [
      { reps: 6, weightKg: 10 },
      { reps: 6, weightKg: 10 },
      { reps: 6, weightKg: 10 },
    ], 80.1),

    // 4 days ago
    buildWorkout('w_4a', -4, 'compound', 'Bench Press', [
      { reps: 6, weightKg: 80 },
      { reps: 6, weightKg: 85 },
      { reps: 5, weightKg: 90 },
      { reps: 4, weightKg: 92.5 },
    ], 80.3, 'Paused first rep every set'),
    buildWorkout('w_4b', -4, 'compound', 'Weighted Pull-Up', [
      { reps: 6, weightKg: 15 },
      { reps: 6, weightKg: 17.5 },
      { reps: 6, weightKg: 17.5 },
    ], 80.3, 'Added plate weight'),
    buildWorkout('w_4c', -4, 'accessory', 'Dumbbell Bicep Curl', [
      { reps: 10, weightKg: 16 },
      { reps: 10, weightKg: 18 },
      { reps: 8, weightKg: 20 },
    ], 80.3),
    buildWorkout('w_4d', -4, 'accessory', 'Triceps Rope Pushdown', [
      { reps: 12, weightKg: 30 },
      { reps: 12, weightKg: 32.5 },
      { reps: 10, weightKg: 35 },
    ], 80.3),

    // 7 days ago
    buildWorkout('w_7a', -7, 'compound', 'Deadlift', [
      { reps: 5, weightKg: 115 },
      { reps: 5, weightKg: 130 },
      { reps: 3, weightKg: 140 },
    ], 80.6),
    buildWorkout('w_7b', -7, 'compound', 'Bench Press', [
      { reps: 6, weightKg: 77.5 },
      { reps: 6, weightKg: 82.5 },
      { reps: 6, weightKg: 85 },
    ], 80.6),
    buildWorkout('w_7c', -7, 'accessory', 'Lateral Raise', [
      { reps: 15, weightKg: 10 },
      { reps: 15, weightKg: 12.5 },
      { reps: 12, weightKg: 12.5 },
    ], 80.6),

    // 10 days ago
    buildWorkout('w_10a', -10, 'compound', 'Back Squat', [
      { reps: 5, weightKg: 95 },
      { reps: 5, weightKg: 105 },
      { reps: 5, weightKg: 110 },
    ], 81.0),
    buildWorkout('w_10b', -10, 'compound', 'Romanian Deadlift (RDL)', [
      { reps: 8, weightKg: 85 },
      { reps: 8, weightKg: 90 },
      { reps: 8, weightKg: 90 },
    ], 81.0),
  ];

  const runs = [
    {
      id: 'r_1',
      date: localDateISO(-1),
      type: 'easy' as const,
      distanceKm: 6.2,
      durationSec: 34 * 60 + 20,
      rpe: 4,
      notes: 'Relaxed morning shakeout, stayed nose breathing',
      createdAt: Date.now() - 1 * 86400000,
    },
    {
      id: 'r_2',
      date: localDateISO(-3),
      type: 'interval' as const,
      distanceKm: 7.4,
      durationSec: 34 * 60 + 45,
      splitsNote: '6 × 800m @ 3:48/km w/ 2 min jog recovery',
      rpe: 9,
      notes: 'Track session under lights — legs fired up',
      createdAt: Date.now() - 3 * 86400000,
    },
    {
      id: 'r_3',
      date: localDateISO(-5),
      type: 'tempo' as const,
      distanceKm: 8.5,
      durationSec: 40 * 60 + 15,
      splitsNote: '2 km warmup · 5 km @ 4:28/km · 1.5 km cooldown',
      rpe: 7,
      notes: 'Locked straight into threshold rhythm',
      createdAt: Date.now() - 5 * 86400000,
    },
    {
      id: 'r_4',
      date: localDateISO(-6),
      type: 'long' as const,
      distanceKm: 15.0,
      durationSec: 84 * 60 + 30,
      rpe: 7,
      notes: 'Strong negative split on final 3 km',
      createdAt: Date.now() - 6 * 86400000,
    },
    {
      id: 'r_5',
      date: localDateISO(-9),
      type: 'easy' as const,
      distanceKm: 5.5,
      durationSec: 31 * 60 + 10,
      rpe: 4,
      notes: 'Recovery loop after heavy squat day',
      createdAt: Date.now() - 9 * 86400000,
    },
    {
      id: 'r_6',
      date: localDateISO(-12),
      type: 'tempo' as const,
      distanceKm: 7.0,
      durationSec: 33 * 60 + 50,
      rpe: 8,
      notes: 'Rolling hills tempo progression',
      createdAt: Date.now() - 12 * 86400000,
    },
  ];

  return {
    workouts,
    runs,
    bodyWeights,
    manualPRs: [],
    liftGoals: [
      {
        id: 'g_deadlift',
        exerciseKey: 'deadlift',
        exerciseName: 'Deadlift',
        category: 'compound',
        targetWeightKg: 180,
        targetReps: 1,
        note: '2.25× BW milestone',
        createdAt: Date.now() - 5 * 86400000,
      },
      {
        id: 'g_squat',
        exerciseKey: 'back squat',
        exerciseName: 'Back Squat',
        category: 'compound',
        targetWeightKg: 140,
        targetReps: 1,
        note: 'Clean depth, paused bottom',
        createdAt: Date.now() - 4 * 86400000,
      },
      {
        id: 'g_bench',
        exerciseKey: 'bench press',
        category: 'compound',
        exerciseName: 'Bench Press',
        targetWeightKg: 110,
        targetReps: 1,
        createdAt: Date.now() - 3 * 86400000,
      },
    ],
    generalGoals: {
      targetBodyWeightKg: 78,
      weeklyRunKm: 30,
    },
    settings: {
      weightUnit: 'kg',
      distanceUnit: 'km',
      autoScaleWeightByReps: true,
      sampleDataLoaded: true,
    },
  };
}

export function createEmptyState(): AppState {
  return {
    workouts: [],
    runs: [],
    bodyWeights: [],
    manualPRs: [],
    liftGoals: [],
    generalGoals: {},
    settings: {
      weightUnit: 'kg',
      distanceUnit: 'km',
      autoScaleWeightByReps: true,
      sampleDataLoaded: false,
    },
  };
}

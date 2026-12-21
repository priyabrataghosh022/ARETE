export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';
export type LiftCategory = 'compound' | 'accessory';
export type RunType = 'easy' | 'tempo' | 'interval' | 'long';
export type AppTab = 'overview' | 'workouts' | 'runs' | 'bodyweight' | 'log';

export interface SetEntry {
  id: string;
  reps: number;
  weightKg: number; // stored canonically in kg for lossless unit switching
}

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: LiftCategory;
  exerciseName: string;
  sets: SetEntry[];
  totalVolumeKg: number;
  topWeightKg: number;
  est1RMKg: number;
  bodyWeightKgAtLog: number | null;
  notes?: string;
  createdAt: number;
}

export interface RunEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: RunType;
  distanceKm: number; // stored canonically in km
  durationSec: number;
  splitsNote?: string;
  rpe?: number;
  notes?: string;
  createdAt: number;
}

export interface BodyWeightEntry {
  date: string; // YYYY-MM-DD (unique per day)
  weightKg: number; // stored canonically in kg
  note?: string;
  updatedAt: number;
}

export interface CompoundLiftDef {
  id: string;
  name: string;
  shortName: string;
  pattern: 'Hip Hinge' | 'Knee-Dominant' | 'Horizontal Push' | 'Vertical Push' | 'Vertical Pull' | 'Horizontal Pull' | 'Explosive Power';
  isCore: boolean;
  muscles: string;
  athleteBenefit: string;
  defaultSets: number;
  defaultReps: number;
  suggestedBwMultiplier: number; // used to pre-populate sensible starting working weight
}

export interface Quote {
  id: number;
  text: string;
  author: string;
  title: string;
  era: 'Roman Empire' | 'Conqueror' | 'Philosopher' | 'Statesman' | 'Warrior';
  source: string;
}

export interface PRRecord {
  exerciseKey: string;
  exerciseName: string;
  category: LiftCategory;
  heaviestWeightKg: number;
  heaviestReps: number;
  heaviestDate: string;
  bestEst1RMKg: number;
  best1RMDate: string;
  best1RMSetWeightKg: number;
  best1RMSetReps: number;
  bwRatioAtPR: number | null; // heaviestWeight / bw * 100
  bestVolumeKg: number;
  bestVolumeDate: string;
  sessionCount: number;
}

export interface ManualPR {
  id: string;
  exerciseKey: string;
  exerciseName: string;
  category: LiftCategory;
  weightKg: number;
  reps: number;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface LiftGoal {
  id: string;
  exerciseKey: string;
  exerciseName: string;
  category: LiftCategory;
  targetWeightKg: number;
  targetReps: number;
  targetDate?: string;
  note?: string;
  createdAt: number;
}

export interface GeneralGoals {
  targetBodyWeightKg?: number;
  weeklyRunKm?: number;
}

export interface AppSettings {
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  autoScaleWeightByReps: boolean;
  sampleDataLoaded: boolean;
}

export interface AppState {
  workouts: WorkoutEntry[];
  runs: RunEntry[];
  bodyWeights: BodyWeightEntry[];
  manualPRs: ManualPR[];
  liftGoals: LiftGoal[];
  generalGoals: GeneralGoals;
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'pr';
}

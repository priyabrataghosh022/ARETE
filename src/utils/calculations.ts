import {
  BodyWeightEntry,
  DistanceUnit,
  LiftCategory,
  ManualPR,
  PRRecord,
  RunType,
  SetEntry,
  WeightUnit,
  WorkoutEntry,
} from '../types';

export const KG_TO_LB = 2.2046226218;
export const KM_TO_MI = 0.6213711922;

export function localDateISO(offsetDays = 0, baseDate?: Date): string {
  const d = baseDate ? new Date(baseDate) : new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateISO(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  date.setDate(date.getDate() + deltaDays);
  return localDateISO(0, date);
}

export function formatDateShort(dateIso: string): string {
  const today = localDateISO(0);
  const yesterday = localDateISO(-1);
  if (dateIso === today) return 'Today';
  if (dateIso === yesterday) return 'Yesterday';
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateFull(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  return unit === 'lb' ? kg * KG_TO_LB : kg;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value / KG_TO_LB : value;
}

export function roundWeightToPlate(value: number, unit: WeightUnit): number {
  const step = unit === 'lb' ? 5 : 2.5;
  return Math.max(0, Math.round(value / step) * step);
}

export function formatWeight(kg: number, unit: WeightUnit, includeUnit = true): string {
  const raw = kgToDisplay(kg, unit);
  const rounded = Math.round(raw * 10) / 10;
  const formatted = Number.isInteger(rounded) ? rounded.toLocaleString() : rounded.toFixed(1);
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  const raw = Math.round(kgToDisplay(volumeKg, unit));
  return `${raw.toLocaleString()} ${unit}`;
}

export function kmToDisplay(km: number, unit: DistanceUnit): number {
  return unit === 'mi' ? km * KM_TO_MI : km;
}

export function displayToKm(val: number, unit: DistanceUnit): number {
  return unit === 'mi' ? val / KM_TO_MI : val;
}

export function formatDistance(km: number, unit: DistanceUnit, includeUnit = true): string {
  const val = kmToDisplay(km, unit);
  const formatted = val >= 100 ? val.toFixed(0) : val.toFixed(val % 1 === 0 ? 1 : 2);
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatPace(distanceKm: number, durationSec: number, unit: DistanceUnit): string {
  const dist = kmToDisplay(distanceKm, unit);
  if (dist <= 0 || durationSec <= 0) return `--:-- /${unit}`;
  const secPerUnit = durationSec / dist;
  const m = Math.floor(secPerUnit / 60);
  const s = Math.round(secPerUnit % 60);
  if (s === 60) return `${m + 1}:00 /${unit}`;
  return `${m}:${String(s).padStart(2, '0')} /${unit}`;
}

/** Epley 1RM formula */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Inverse Epley: auto-calculates working weight for selected reps from target 1RM */
export function recommendWeightKgForReps(target1RMKg: number, reps: number, unit: WeightUnit): number {
  if (target1RMKg <= 0 || reps <= 0) return 0;
  const rawKg = reps <= 1 ? target1RMKg : target1RMKg / (1 + reps / 30);
  const displayVal = roundWeightToPlate(kgToDisplay(rawKg, unit), unit);
  return displayToKg(displayVal, unit);
}

export function calculateTotalVolumeKg(sets: SetEntry[]): number {
  return sets.reduce((sum, s) => sum + Math.max(0, s.reps) * Math.max(0, s.weightKg), 0);
}

export function calculateTopSet(sets: SetEntry[]): { weightKg: number; reps: number } {
  if (sets.length === 0) return { weightKg: 0, reps: 0 };
  return sets.reduce(
    (best, s) => {
      if (s.weightKg > best.weightKg) return { weightKg: s.weightKg, reps: s.reps };
      if (s.weightKg === best.weightKg && s.reps > best.reps) return { weightKg: s.weightKg, reps: s.reps };
      return best;
    },
    { weightKg: 0, reps: 0 }
  );
}

export function calculateBestEst1RMKg(sets: SetEntry[]): number {
  return sets.reduce((best, s) => Math.max(best, calculateEpley1RM(s.weightKg, s.reps)), 0);
}

export function calculateBwRatio(weightKg: number, bodyWeightKg: number | null): number | null {
  if (!bodyWeightKg || bodyWeightKg <= 0 || weightKg <= 0) return null;
  return (weightKg / bodyWeightKg) * 100;
}

export function getBodyWeightForDate(
  bodyWeights: BodyWeightEntry[],
  dateIso: string
): { weightKg: number | null; isExact: boolean; sourceDate: string | null } {
  if (bodyWeights.length === 0) {
    return { weightKg: null, isExact: false, sourceDate: null };
  }
  const exact = bodyWeights.find((bw) => bw.date === dateIso);
  if (exact) return { weightKg: exact.weightKg, isExact: true, sourceDate: exact.date };

  // Latest entry on or before the target date
  const sortedPrior = [...bodyWeights]
    .filter((bw) => bw.date <= dateIso)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (sortedPrior.length > 0) {
    return { weightKg: sortedPrior[0].weightKg, isExact: false, sourceDate: sortedPrior[0].date };
  }

  // Fallback to earliest recorded weight
  const earliest = [...bodyWeights].sort((a, b) => a.date.localeCompare(b.date))[0];
  return { weightKg: earliest.weightKg, isExact: false, sourceDate: earliest.date };
}

export function getRatioTier(percentBw: number | null, category: LiftCategory): { label: string; colorClass: string } {
  if (percentBw === null || percentBw <= 0) {
    return { label: 'Log BW', colorClass: 'text-slate-400 border-slate-700 bg-slate-800/40' };
  }
  if (category === 'accessory') {
    if (percentBw >= 75) return { label: 'Elite', colorClass: 'text-amber-300 border-amber-400/40 bg-amber-500/15' };
    if (percentBw >= 45) return { label: 'Strong', colorClass: 'text-sky-300 border-sky-400/40 bg-sky-500/15' };
    if (percentBw >= 25) return { label: 'Solid', colorClass: 'text-blue-300 border-blue-400/40 bg-blue-500/15' };
    return { label: 'Base', colorClass: 'text-slate-300 border-slate-600 bg-slate-700/30' };
  }
  if (percentBw >= 180) return { label: 'Elite', colorClass: 'text-amber-300 border-amber-400/40 bg-amber-500/15' };
  if (percentBw >= 140) return { label: 'Advanced', colorClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/15' };
  if (percentBw >= 100) return { label: 'Proficient', colorClass: 'text-sky-300 border-sky-400/40 bg-sky-500/15' };
  if (percentBw >= 65) return { label: 'Building', colorClass: 'text-blue-300 border-blue-400/40 bg-blue-500/15' };
  return { label: 'Foundation', colorClass: 'text-slate-300 border-slate-600 bg-slate-700/30' };
}

export function normalizeExerciseKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function computeExercisePRs(
  workouts: WorkoutEntry[],
  bodyWeights: BodyWeightEntry[],
  filterCategory?: LiftCategory,
  manualPRs: ManualPR[] = []
): PRRecord[] {
  const map = new Map<string, PRRecord>();

  const filteredManual = filterCategory
    ? manualPRs.filter((m) => m.category === filterCategory)
    : manualPRs;

  for (const m of filteredManual) {
    const key = normalizeExerciseKey(m.exerciseName);
    const bw = getBodyWeightForDate(bodyWeights, m.date).weightKg;
    const est1RM = calculateEpley1RM(m.weightKg, m.reps);
    const ratio = calculateBwRatio(m.weightKg, bw);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        exerciseKey: key,
        exerciseName: m.exerciseName,
        category: m.category,
        heaviestWeightKg: m.weightKg,
        heaviestReps: m.reps,
        heaviestDate: m.date,
        bestEst1RMKg: est1RM,
        best1RMDate: m.date,
        best1RMSetWeightKg: m.weightKg,
        best1RMSetReps: m.reps,
        bwRatioAtPR: ratio,
        bestVolumeKg: m.weightKg * m.reps,
        bestVolumeDate: m.date,
        sessionCount: 0,
      });
    } else {
      if (
        m.weightKg > existing.heaviestWeightKg ||
        (m.weightKg === existing.heaviestWeightKg && m.reps > existing.heaviestReps)
      ) {
        existing.heaviestWeightKg = m.weightKg;
        existing.heaviestReps = m.reps;
        existing.heaviestDate = m.date;
        existing.bwRatioAtPR = ratio;
      }
      if (est1RM > existing.bestEst1RMKg) {
        existing.bestEst1RMKg = est1RM;
        existing.best1RMDate = m.date;
        existing.best1RMSetWeightKg = m.weightKg;
        existing.best1RMSetReps = m.reps;
      }
    }
  }

  const filtered = filterCategory ? workouts.filter((w) => w.category === filterCategory) : workouts;

  for (const w of filtered) {
    const key = normalizeExerciseKey(w.exerciseName);
    const bw = w.bodyWeightKgAtLog ?? getBodyWeightForDate(bodyWeights, w.date).weightKg;
    const topSet = calculateTopSet(w.sets);
    const best1RMSet = w.sets.reduce(
      (best, s) => {
        const rm = calculateEpley1RM(s.weightKg, s.reps);
        return rm > best.rm ? { rm, weightKg: s.weightKg, reps: s.reps } : best;
      },
      { rm: 0, weightKg: 0, reps: 0 }
    );
    const totalVol = calculateTotalVolumeKg(w.sets);
    const ratio = calculateBwRatio(topSet.weightKg, bw);

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        exerciseKey: key,
        exerciseName: w.exerciseName,
        category: w.category,
        heaviestWeightKg: topSet.weightKg,
        heaviestReps: topSet.reps,
        heaviestDate: w.date,
        bestEst1RMKg: best1RMSet.rm,
        best1RMDate: w.date,
        best1RMSetWeightKg: best1RMSet.weightKg,
        best1RMSetReps: best1RMSet.reps,
        bwRatioAtPR: ratio,
        bestVolumeKg: totalVol,
        bestVolumeDate: w.date,
        sessionCount: 1,
      });
    } else {
      existing.sessionCount += 1;
      if (
        topSet.weightKg > existing.heaviestWeightKg ||
        (topSet.weightKg === existing.heaviestWeightKg && topSet.reps > existing.heaviestReps)
      ) {
        existing.heaviestWeightKg = topSet.weightKg;
        existing.heaviestReps = topSet.reps;
        existing.heaviestDate = w.date;
        existing.bwRatioAtPR = ratio;
      }
      if (best1RMSet.rm > existing.bestEst1RMKg) {
        existing.bestEst1RMKg = best1RMSet.rm;
        existing.best1RMDate = w.date;
        existing.best1RMSetWeightKg = best1RMSet.weightKg;
        existing.best1RMSetReps = best1RMSet.reps;
      }
      if (totalVol > existing.bestVolumeKg) {
        existing.bestVolumeKg = totalVol;
        existing.bestVolumeDate = w.date;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.heaviestWeightKg - a.heaviestWeightKg);
}

export function getDailyQuoteIndex(total: number, dateIso: string): number {
  let hash = 0;
  for (let i = 0; i < dateIso.length; i++) {
    hash = (hash * 31 + dateIso.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % total;
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const RUN_TYPE_META: Record<
  RunType,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    zone: string;
    colorHex: string;
    badgeClass: string;
    barClass: string;
    activeCardClass: string;
  }
> = {
  easy: {
    label: 'Easy Run',
    shortLabel: 'Easy',
    subtitle: 'Aerobic base & recovery mileage',
    zone: 'Zone 2',
    colorHex: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
    barClass: 'bg-sky-400',
    activeCardClass: 'border-sky-400 bg-sky-500/15 shadow-[0_0_24px_-8px_rgba(56,189,248,0.55)]',
  },
  tempo: {
    label: 'Tempo Run',
    shortLabel: 'Tempo',
    subtitle: 'Comfortably hard lactate threshold',
    zone: 'Zone 3–4',
    colorHex: '#3b82f6',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
    barClass: 'bg-blue-500',
    activeCardClass: 'border-blue-400 bg-blue-500/20 shadow-[0_0_24px_-8px_rgba(59,130,246,0.6)]',
  },
  interval: {
    label: 'Interval Run',
    shortLabel: 'Interval',
    subtitle: 'High-speed repeats & VO2 max',
    zone: 'Zone 4–5',
    colorHex: '#818cf8',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    barClass: 'bg-indigo-400',
    activeCardClass: 'border-indigo-400 bg-indigo-500/20 shadow-[0_0_24px_-8px_rgba(129,140,248,0.6)]',
  },
  long: {
    label: 'Long Run',
    shortLabel: 'Long',
    subtitle: 'Endurance, mental grit & stamina',
    zone: 'Zone 2–3',
    colorHex: '#22d3ee',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    barClass: 'bg-cyan-400',
    activeCardClass: 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_-8px_rgba(34,211,238,0.55)]',
  },
};

export const RUN_TYPES: RunType[] = ['easy', 'tempo', 'interval', 'long'];

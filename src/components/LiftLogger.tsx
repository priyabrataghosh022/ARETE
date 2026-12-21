import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Check,
  Dumbbell,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CompoundLiftDef,
  LiftCategory,
  PRRecord,
  SetEntry,
  WeightUnit,
  WorkoutEntry,
} from '../types';
import {
  ACCESSORY_SUGGESTIONS,
  COMPOUND_LIFTS,
  LIFT_PATTERNS,
} from '../data/compoundLifts';
import {
  calculateBestEst1RMKg,
  calculateBwRatio,
  calculateEpley1RM,
  calculateTopSet,
  calculateTotalVolumeKg,
  displayToKg,
  formatVolume,
  formatWeight,
  getRatioTier,
  kgToDisplay,
  makeId,
  normalizeExerciseKey,
  recommendWeightKgForReps,
  roundWeightToPlate,
} from '../utils/calculations';

interface LiftLoggerProps {
  category: LiftCategory;
  selectedDate: string;
  weightUnit: WeightUnit;
  autoScaleWeightByReps: boolean;
  onToggleAutoScale: (enabled: boolean) => void;
  bodyWeightKg: number | null;
  allPRs: PRRecord[];
  pastExerciseNames: string[];
  externalSelectedExercise?: string | null;
  onConsumeExternalExercise?: () => void;
  onLogWorkout: (
    entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'totalVolumeKg' | 'topWeightKg' | 'est1RMKg'>
  ) => void;
}

const QUICK_SETS = [1, 2, 3, 4, 5, 6];
const QUICK_REPS = [1, 3, 5, 6, 8, 10, 12, 15];

function makeSets(count: number, reps: number, weightKg: number): SetEntry[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `set_${idx + 1}_${makeId('s')}`,
    reps,
    weightKg,
  }));
}

export function LiftLogger({
  category,
  selectedDate,
  weightUnit,
  autoScaleWeightByReps,
  onToggleAutoScale,
  bodyWeightKg,
  allPRs,
  pastExerciseNames,
  externalSelectedExercise,
  onConsumeExternalExercise,
  onLogWorkout,
}: LiftLoggerProps) {
  const isCompound = category === 'compound';

  // Compound picker filter state
  const [patternFilter, setPatternFilter] = useState<string>('Core 5');
  const [selectedCompoundId, setSelectedCompoundId] = useState<string>(COMPOUND_LIFTS[0].id);

  // Accessory free-text input state
  const [accessoryName, setAccessoryName] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Sets / Reps / Weight Auto-Calc state
  const [numSets, setNumSets] = useState<number>(isCompound ? 4 : 3);
  const [targetReps, setTargetReps] = useState<number>(isCompound ? 5 : 10);
  const [anchor1RMKg, setAnchor1RMKg] = useState<number>(0);
  const [sets, setSets] = useState<SetEntry[]>(() => makeSets(isCompound ? 4 : 3, isCompound ? 5 : 10, isCompound ? 100 : 15));
  const [notes, setNotes] = useState('');

  const inputWrapRef = useRef<HTMLDivElement>(null);

  const selectedCompound: CompoundLiftDef = useMemo(
    () => COMPOUND_LIFTS.find((c) => c.id === selectedCompoundId) ?? COMPOUND_LIFTS[0],
    [selectedCompoundId]
  );

  const activeExerciseName = isCompound ? selectedCompound.name : accessoryName.trim();

  const matchingPR = useMemo(() => {
    if (!activeExerciseName) return null;
    const key = normalizeExerciseKey(activeExerciseName);
    return allPRs.find((p) => p.exerciseKey === key) ?? null;
  }, [activeExerciseName, allPRs]);

  // Compute smart starting weight for an exercise
  const getStarterWeightKg = (name: string, reps: number, compoundDef?: CompoundLiftDef) => {
    const key = normalizeExerciseKey(name);
    const pr = allPRs.find((p) => p.exerciseKey === key);
    if (pr && pr.bestEst1RMKg > 0) {
      // Slightly under 1RM curve for working sets (~92% of est 1RM curve feels natural)
      const target1RM = pr.bestEst1RMKg * 0.94;
      return {
        weightKg: recommendWeightKgForReps(target1RM, reps, weightUnit),
        anchor1RM: target1RM,
      };
    }
    const bw = bodyWeightKg && bodyWeightKg > 0 ? bodyWeightKg : 75;
    if (compoundDef) {
      const est1RM = bw * compoundDef.suggestedBwMultiplier;
      return {
        weightKg: recommendWeightKgForReps(est1RM, reps, weightUnit),
        anchor1RM: est1RM,
      };
    }
    // Accessory default
    const baseKg = roundWeightToPlate(kgToDisplay(bw * 0.2, weightUnit), weightUnit);
    const wKg = displayToKg(baseKg, weightUnit);
    return {
      weightKg: wKg,
      anchor1RM: calculateEpley1RM(wKg, reps),
    };
  };

  // Re-seed calculator when compound exercise selection changes
  useEffect(() => {
    if (!isCompound) return;
    const { weightKg, anchor1RM } = getStarterWeightKg(
      selectedCompound.name,
      selectedCompound.defaultReps,
      selectedCompound
    );
    setNumSets(selectedCompound.defaultSets);
    setTargetReps(selectedCompound.defaultReps);
    setAnchor1RMKg(anchor1RM);
    setSets(makeSets(selectedCompound.defaultSets, selectedCompound.defaultReps, weightKg));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompoundId, isCompound]);

  // Handle external selection (e.g., clicking a card on the PR leaderboard)
  useEffect(() => {
    if (!externalSelectedExercise) return;
    if (isCompound) {
      const found = COMPOUND_LIFTS.find(
        (c) => normalizeExerciseKey(c.name) === normalizeExerciseKey(externalSelectedExercise)
      );
      if (found) {
        setSelectedCompoundId(found.id);
        if (!found.isCore) setPatternFilter('All');
      }
    } else {
      setAccessoryName(externalSelectedExercise);
      const { weightKg, anchor1RM } = getStarterWeightKg(externalSelectedExercise, targetReps);
      setAnchor1RMKg(anchor1RM);
      setSets(makeSets(numSets, targetReps, weightKg));
    }
    onConsumeExternalExercise?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSelectedExercise]);

  // Close suggestion dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (inputWrapRef.current && !inputWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Automatically generate `count` weight slots when user picks number of Sets
  const handleSetCountChange = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(12, nextCount));
    setNumSets(clamped);
    setSets((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const template = prev[prev.length - 1] ?? { reps: targetReps, weightKg: 0 };
      const extras = makeSets(clamped - prev.length, template.reps, template.weightKg);
      return [...prev, ...extras];
    });
  };

  // Automatically recalculate reps & (when Auto-Scale ON) weights from strength curve!
  const handleTargetRepsChange = (nextReps: number) => {
    const clamped = Math.max(1, Math.min(50, nextReps));
    setTargetReps(clamped);

    setSets((prev) => {
      const currentRefWeight = prev[0]?.weightKg ?? 0;
      const effective1RM =
        anchor1RMKg > 0 ? anchor1RMKg : calculateEpley1RM(currentRefWeight, prev[0]?.reps || clamped);

      if (autoScaleWeightByReps && effective1RM > 0) {
        const autoWeightKg = recommendWeightKgForReps(effective1RM, clamped, weightUnit);
        return prev.map((s) => ({ ...s, reps: clamped, weightKg: autoWeightKg }));
      }
      return prev.map((s) => ({ ...s, reps: clamped }));
    });
  };

  // Adjust base weight across all sets and re-anchor 1RM curve
  const applyBaseWeightDisplay = (displayVal: number) => {
    const safe = Math.max(0, displayVal);
    const weightKg = displayToKg(safe, weightUnit);
    setAnchor1RMKg(calculateEpley1RM(weightKg, targetReps));
    setSets((prev) => prev.map((s) => ({ ...s, weightKg })));
  };

  const nudgeAllWeights = (deltaDisplay: number) => {
    const currentDisplay = kgToDisplay(sets[0]?.weightKg ?? 0, weightUnit);
    const next = roundWeightToPlate(Math.max(0, currentDisplay + deltaDisplay), weightUnit);
    applyBaseWeightDisplay(next);
  };

  const updateSingleSet = (id: string, patch: { reps?: number; weightDisplay?: number }) => {
    setSets((prev) => {
      const next = prev.map((s) => {
        if (s.id !== id) return s;
        return {
          ...s,
          reps: patch.reps !== undefined ? Math.max(1, Math.min(100, patch.reps)) : s.reps,
          weightKg:
            patch.weightDisplay !== undefined
              ? displayToKg(Math.max(0, patch.weightDisplay), weightUnit)
              : s.weightKg,
        };
      });
      if (next[0] && next[0].id === id && patch.weightDisplay !== undefined) {
        setAnchor1RMKg(calculateEpley1RM(next[0].weightKg, next[0].reps));
      }
      return next;
    });
  };

  const syncAllSetsToFirst = () => {
    if (sets.length === 0) return;
    const first = sets[0];
    setTargetReps(first.reps);
    setAnchor1RMKg(calculateEpley1RM(first.weightKg, first.reps));
    setSets((prev) => prev.map((s) => ({ ...s, reps: first.reps, weightKg: first.weightKg })));
  };

  const loadFromPR = () => {
    if (!matchingPR) return;
    const target1RM = matchingPR.bestEst1RMKg;
    setAnchor1RMKg(target1RM);
    const wKg = recommendWeightKgForReps(target1RM, targetReps, weightUnit);
    setSets(makeSets(numSets, targetReps, wKg));
  };

  // Filtered compound lift pills
  const filteredCompounds = useMemo(() => {
    if (patternFilter === 'Core 5') return COMPOUND_LIFTS.filter((c) => c.isCore);
    if (patternFilter === 'All') return COMPOUND_LIFTS;
    return COMPOUND_LIFTS.filter((c) => c.pattern === patternFilter);
  }, [patternFilter]);

  // Autocomplete suggestions for accessory input
  const filteredSuggestions = useMemo(() => {
    const merged = Array.from(new Set([...pastExerciseNames, ...ACCESSORY_SUGGESTIONS]));
    const q = accessoryName.trim().toLowerCase();
    if (!q) return merged.slice(0, 8);
    return merged.filter((name) => name.toLowerCase().includes(q)).slice(0, 8);
  }, [accessoryName, pastExerciseNames]);

  // Live metrics
  const totalVolumeKg = useMemo(() => calculateTotalVolumeKg(sets), [sets]);
  const topSet = useMemo(() => calculateTopSet(sets), [sets]);
  const est1RMKg = useMemo(() => calculateBestEst1RMKg(sets), [sets]);
  const bwRatio = useMemo(() => calculateBwRatio(topSet.weightKg, bodyWeightKg), [topSet.weightKg, bodyWeightKg]);
  const est1RMBwRatio = useMemo(() => calculateBwRatio(est1RMKg, bodyWeightKg), [est1RMKg, bodyWeightKg]);
  const ratioTier = getRatioTier(bwRatio, category);

  const beatsWeightPR = Boolean(matchingPR && topSet.weightKg > matchingPR.heaviestWeightKg);
  const beats1RMPR = Boolean(matchingPR && est1RMKg > matchingPR.bestEst1RMKg && !beatsWeightPR);
  const baseWeightDisplay = Math.round(kgToDisplay(sets[0]?.weightKg ?? 0, weightUnit) * 10) / 10;
  const plateSteps = weightUnit === 'lb' ? [-10, -5, 5, 10, 25] : [-10, -5, -2.5, 2.5, 5, 10];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExerciseName) return;
    if (sets.length === 0) return;

    onLogWorkout({
      date: selectedDate,
      category,
      exerciseName: activeExerciseName,
      sets: sets.map((s) => ({ ...s, id: makeId('set') })),
      bodyWeightKgAtLog: bodyWeightKg,
      notes: notes.trim() || undefined,
    });

    setNotes('');
    if (!isCompound) {
      setAccessoryName('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="iron-card rounded-2xl p-4 sm:p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
              isCompound
                ? 'border-sky-400/40 bg-gradient-to-br from-blue-600/40 to-cyan-500/20 text-sky-300'
                : 'border-indigo-400/40 bg-gradient-to-br from-indigo-600/40 to-blue-500/20 text-indigo-300'
            }`}
          >
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
              {isCompound ? 'Compound Lift Logger' : 'Accessory Lift Logger'}
            </h2>
            <p className="text-xs text-slate-400">
              {isCompound
                ? 'Core 5 athletic lifts + research-backed strength & power movements.'
                : 'Type any accessory movement — track sets, reps, weight, %BW & PRs automatically.'}
            </p>
          </div>
        </div>

        {/* Smart Auto-Scale Toggle */}
        <button
          type="button"
          onClick={() => onToggleAutoScale(!autoScaleWeightByReps)}
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            autoScaleWeightByReps
              ? 'border-sky-400/45 bg-sky-500/15 text-sky-200 shadow-[0_0_16px_-6px_rgba(56,189,248,0.6)]'
              : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:border-slate-600'
          }`}
          title="When enabled, changing reps automatically recalculates weights via the Epley strength curve"
        >
          <Calculator className="h-3.5 w-3.5" />
          <span>Auto-Calc Weight by Reps</span>
          <span
            className={`rounded-full px-1.5 py-px text-[10px] font-bold uppercase ${
              autoScaleWeightByReps ? 'bg-sky-400/25 text-sky-200' : 'bg-slate-700 text-slate-400'
            }`}
          >
            {autoScaleWeightByReps ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Exercise Picker */}
      {isCompound ? (
        <div className="mb-5 space-y-3">
          {/* Pattern filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {LIFT_PATTERNS.map((pat) => (
              <button
                key={pat}
                type="button"
                onClick={() => setPatternFilter(pat)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  patternFilter === pat
                    ? 'border-sky-400/60 bg-blue-600/30 text-white'
                    : 'border-blue-400/15 bg-[#081326] text-slate-400 hover:border-blue-400/40 hover:text-slate-200'
                }`}
              >
                {pat}
              </button>
            ))}
          </div>

          {/* Compound cards grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {filteredCompounds.map((lift) => {
              const active = lift.id === selectedCompoundId;
              const pr = allPRs.find((p) => p.exerciseKey === normalizeExerciseKey(lift.name));
              return (
                <button
                  key={lift.id}
                  type="button"
                  onClick={() => setSelectedCompoundId(lift.id)}
                  className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-sky-400 bg-gradient-to-br from-blue-600/35 to-cyan-600/15 shadow-[0_0_20px_-8px_rgba(56,189,248,0.65)]'
                      : 'border-blue-400/15 bg-[#071324] hover:border-blue-400/45 hover:bg-[#0d1f3a]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className={`text-xs font-bold leading-tight ${active ? 'text-white' : 'text-slate-200'}`}>
                      {lift.shortName}
                    </span>
                    {lift.isCore && (
                      <span className="shrink-0 rounded bg-amber-500/20 px-1 py-px text-[8px] font-bold uppercase text-amber-300">
                        Core
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] text-slate-400">{lift.pattern}</span>
                    {pr && (
                      <span className="shrink-0 font-mono-num text-[10px] font-bold text-amber-300">
                        {formatWeight(pr.heaviestWeightKg, weightUnit, false)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected lift athletic brief + current PR */}
          <div className="flex flex-col gap-2 rounded-xl border border-blue-400/20 bg-[#071324]/90 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white">{selectedCompound.name}</span>
                <span className="rounded border border-blue-400/25 bg-blue-500/10 px-1.5 py-px text-[10px] font-semibold uppercase text-sky-300">
                  {selectedCompound.pattern}
                </span>
                <span className="text-[11px] text-slate-400">{selectedCompound.muscles}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">{selectedCompound.athleteBenefit}</p>
            </div>
            {matchingPR && (
              <button
                type="button"
                onClick={loadFromPR}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-left transition hover:bg-amber-500/20"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Current PR (Use Curve)
                  </div>
                  <div className="font-mono-num text-xs font-bold text-white">
                    {formatWeight(matchingPR.heaviestWeightKg, weightUnit)} × {matchingPR.heaviestReps}
                    <span className="ml-1.5 text-amber-300/90">
                      (1RM {formatWeight(matchingPR.bestEst1RMKg, weightUnit)})
                    </span>
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mb-5 space-y-2.5" ref={inputWrapRef}>
          <label className="block text-xs font-bold uppercase tracking-wider text-sky-300">
            Accessory Exercise Name
          </label>
          <div className="relative flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                type="text"
                value={accessoryName}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setAccessoryName(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Type any accessory (e.g., Dumbbell Bicep Curl, Face Pull, Calf Raise...)"
                required
                className="w-full rounded-xl border border-blue-400/30 bg-[#061121] px-4 py-2.5 text-sm font-medium text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20"
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-blue-400/30 bg-[#0a182d] p-1.5 shadow-2xl">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Suggestions &amp; Past Logs
                  </div>
                  {filteredSuggestions.map((sug) => {
                    const pr = allPRs.find((p) => p.exerciseKey === normalizeExerciseKey(sug));
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setAccessoryName(sug);
                          setShowSuggestions(false);
                          const { weightKg, anchor1RM } = getStarterWeightKg(sug, targetReps);
                          setAnchor1RMKg(anchor1RM);
                          setSets(makeSets(numSets, targetReps, weightKg));
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 transition hover:bg-blue-500/20 hover:text-white"
                      >
                        <span>{sug}</span>
                        {pr && (
                          <span className="font-mono-num text-[10px] font-semibold text-amber-300">
                            PR {formatWeight(pr.heaviestWeightKg, weightUnit)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {matchingPR && (
              <button
                type="button"
                onClick={loadFromPR}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-left transition hover:bg-amber-500/20"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-300">PR</div>
                  <div className="font-mono-num text-xs font-bold text-white">
                    {formatWeight(matchingPR.heaviestWeightKg, weightUnit)} × {matchingPR.heaviestReps}
                  </div>
                </div>
              </button>
            )}
          </div>
          {/* Quick chips */}
          <div className="flex flex-wrap gap-1.5">
            {['Dumbbell Bicep Curl', 'Triceps Rope Pushdown', 'Lateral Raise', 'Face Pull', 'Nordic Hamstring Curl', 'Hanging Leg Raise'].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setAccessoryName(chip);
                    const { weightKg, anchor1RM } = getStarterWeightKg(chip, targetReps);
                    setAnchor1RMKg(anchor1RM);
                    setSets(makeSets(numSets, targetReps, weightKg));
                  }}
                  className="rounded-full border border-blue-400/20 bg-[#081326] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-sky-400/50 hover:text-sky-200"
                >
                  + {chip}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Sets / Reps / Base Weight Controls */}
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {/* SETS */}
        <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              1. Number of Sets
            </span>
            <span className="text-[10px] text-slate-400">Auto-creates rows</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSetCountChange(numSets - 1)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-[#0c1d36] text-white transition hover:border-sky-400 hover:bg-blue-600/30"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min="1"
              max="12"
              value={numSets}
              onChange={(e) => handleSetCountChange(parseInt(e.target.value || '1', 10))}
              className="h-9 w-full rounded-lg border border-blue-400/25 bg-[#050d1a] text-center font-display text-2xl font-bold text-white outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => handleSetCountChange(numSets + 1)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-[#0c1d36] text-white transition hover:border-sky-400 hover:bg-blue-600/30"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {QUICK_SETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSetCountChange(n)}
                className={`flex-1 rounded-md py-1 font-mono-num text-[11px] font-bold transition ${
                  numSets === n
                    ? 'bg-blue-600 text-white shadow'
                    : 'bg-[#0c1c33] text-slate-400 hover:bg-blue-500/20 hover:text-white'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* REPS */}
        <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              2. Reps per Set
            </span>
            <span className="text-[10px] text-sky-300/80">
              {autoScaleWeightByReps ? 'Auto-scales weight' : 'Manual weight'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTargetRepsChange(targetReps - 1)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-[#0c1d36] text-white transition hover:border-sky-400 hover:bg-blue-600/30"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min="1"
              max="50"
              value={targetReps}
              onChange={(e) => handleTargetRepsChange(parseInt(e.target.value || '1', 10))}
              className="h-9 w-full rounded-lg border border-blue-400/25 bg-[#050d1a] text-center font-display text-2xl font-bold text-white outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => handleTargetRepsChange(targetReps + 1)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-[#0c1d36] text-white transition hover:border-sky-400 hover:bg-blue-600/30"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {QUICK_REPS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleTargetRepsChange(n)}
                className={`flex-1 rounded-md py-1 font-mono-num text-[11px] font-bold transition ${
                  targetReps === n
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-[#0c1c33] text-slate-400 hover:bg-blue-500/20 hover:text-white'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* WORKING WEIGHT */}
        <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              3. Weight ({weightUnit})
            </span>
            <span className="text-[10px] text-slate-400">Applies to all sets</span>
          </div>
          <div className="relative">
            <input
              type="number"
              step={weightUnit === 'lb' ? '5' : '2.5'}
              min="0"
              value={baseWeightDisplay}
              onChange={(e) => applyBaseWeightDisplay(parseFloat(e.target.value || '0'))}
              className="h-9 w-full rounded-lg border border-blue-400/30 bg-[#050d1a] px-3 pr-10 text-center font-display text-2xl font-bold text-white outline-none focus:border-sky-400"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase text-sky-400">
              {weightUnit}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {plateSteps.map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => nudgeAllWeights(delta)}
                className={`flex-1 rounded-md py-1 font-mono-num text-[10px] font-bold transition ${
                  delta > 0
                    ? 'bg-blue-600/25 text-sky-200 hover:bg-blue-500/40'
                    : 'bg-[#0c1c33] text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-Generated Per-Set Weight Slots */}
      <div className="mb-4 rounded-xl border border-blue-400/20 bg-[#061121] p-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
              Auto-Generated Set Weights ({sets.length} {sets.length === 1 ? 'Set' : 'Sets'})
            </span>
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              — edit any set individually for pyramid or drop sets
            </span>
          </div>
          {sets.length > 1 && (
            <button
              type="button"
              onClick={syncAllSetsToFirst}
              className="flex items-center gap-1 rounded-lg border border-blue-400/25 bg-blue-950/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-sky-300 transition hover:border-sky-400/50 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" /> Sync All to Set 1
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s, idx) => {
            const setDisp = Math.round(kgToDisplay(s.weightKg, weightUnit) * 10) / 10;
            const setVolKg = s.reps * s.weightKg;
            const setBwPct = calculateBwRatio(s.weightKg, bodyWeightKg);
            return (
              <div
                key={s.id}
                className="flex items-center gap-2 rounded-xl border border-blue-400/20 bg-[#0a182d] px-2.5 py-2"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600/25 font-mono-num text-xs font-bold text-sky-300">
                  S{idx + 1}
                </div>
                <div className="flex flex-1 items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      step={weightUnit === 'lb' ? '5' : '2.5'}
                      min="0"
                      value={setDisp}
                      onChange={(e) =>
                        updateSingleSet(s.id, { weightDisplay: parseFloat(e.target.value || '0') })
                      }
                      aria-label={`Set ${idx + 1} weight`}
                      className="w-full rounded-lg border border-blue-400/20 bg-[#050e1c] px-2 py-1 pr-6 font-mono-num text-xs font-bold text-white outline-none focus:border-sky-400"
                    />
                    <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase text-slate-400">
                      {weightUnit}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-500">×</span>
                  <div className="relative w-14">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={s.reps}
                      onChange={(e) =>
                        updateSingleSet(s.id, { reps: parseInt(e.target.value || '1', 10) })
                      }
                      aria-label={`Set ${idx + 1} reps`}
                      className="w-full rounded-lg border border-blue-400/20 bg-[#050e1c] px-2 py-1 text-center font-mono-num text-xs font-bold text-sky-200 outline-none focus:border-sky-400"
                    />
                  </div>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <div className="font-mono-num text-[10px] font-semibold text-slate-300">
                    {formatVolume(setVolKg, weightUnit)}
                  </div>
                  {setBwPct !== null && (
                    <div className="font-mono-num text-[9px] text-sky-400">
                      {setBwPct.toFixed(0)}% BW
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Metrics Readout Strip */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-xl border border-sky-400/30 bg-gradient-to-br from-blue-600/20 to-[#071324] p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            Total Volume
          </div>
          <div className="mt-0.5 font-display text-3xl font-extrabold leading-none text-white">
            {formatVolume(totalVolumeKg, weightUnit).split(' ')[0]}
            <span className="ml-1 text-sm font-semibold text-sky-300">{weightUnit}</span>
          </div>
          <div className="mt-1 font-mono-num text-[10px] text-slate-400">
            {sets.length} sets · {sets.reduce((sum, s) => sum + s.reps, 0)} total reps
          </div>
        </div>

        <div className="rounded-xl border border-blue-400/25 bg-[#071324] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              % of Body Weight
            </span>
            <span className={`rounded border px-1.5 py-px text-[9px] font-bold uppercase ${ratioTier.colorClass}`}>
              {ratioTier.label}
            </span>
          </div>
          <div className="mt-0.5 font-display text-3xl font-extrabold leading-none text-sky-300">
            {bwRatio !== null ? `${bwRatio.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${Math.min(100, (bwRatio ?? 0) / 2)}%` }}
            />
          </div>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            beatsWeightPR || beats1RMPR
              ? 'border-amber-400/55 bg-gradient-to-br from-amber-500/20 to-[#182238]'
              : 'border-blue-400/25 bg-[#071324]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Top Set Weight
            </span>
            {beatsWeightPR && (
              <span className="flex items-center gap-0.5 rounded bg-amber-400/25 px-1.5 py-px text-[9px] font-extrabold uppercase text-amber-300">
                <Sparkles className="h-2.5 w-2.5" /> New PR
              </span>
            )}
          </div>
          <div className="mt-0.5 font-display text-3xl font-extrabold leading-none text-white">
            {formatWeight(topSet.weightKg, weightUnit, false)}
            <span className="ml-1 text-sm font-semibold text-slate-300">
              {weightUnit} × {topSet.reps}
            </span>
          </div>
          <div className="mt-1 font-mono-num text-[10px] text-slate-400">
            {matchingPR
              ? `Prev PR: ${formatWeight(matchingPR.heaviestWeightKg, weightUnit)} × ${matchingPR.heaviestReps}`
              : 'First log sets your PR'}
          </div>
        </div>

        <div className="rounded-xl border border-blue-400/25 bg-[#071324] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Est. 1RM (Epley)
            </span>
            {beats1RMPR && (
              <span className="rounded bg-amber-400/20 px-1.5 py-px text-[9px] font-bold uppercase text-amber-300">
                1RM PR
              </span>
            )}
          </div>
          <div className="mt-0.5 font-display text-3xl font-extrabold leading-none text-cyan-300">
            {formatWeight(est1RMKg, weightUnit, false)}
            <span className="ml-1 text-sm font-semibold text-cyan-400/80">{weightUnit}</span>
          </div>
          <div className="mt-1 font-mono-num text-[10px] text-slate-400">
            {est1RMBwRatio !== null ? `${est1RMBwRatio.toFixed(1)}% of BW max` : 'Log BW for % ratio'}
          </div>
        </div>
      </div>

      {/* Notes + Submit */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional session note (e.g., paused reps, belt on top set, felt explosive)..."
          className="flex-1 rounded-xl border border-blue-400/20 bg-[#061121] px-3.5 py-2.5 text-xs text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-sky-400"
        />
        <button
          type="submit"
          className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] ${
            beatsWeightPR || beats1RMPR
              ? 'bg-gradient-to-r from-amber-500 via-blue-600 to-sky-500 shadow-amber-500/25'
              : 'bg-gradient-to-r from-blue-600 to-sky-500 shadow-blue-600/35'
          }`}
        >
          {beatsWeightPR || beats1RMPR ? <Trophy className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {beatsWeightPR
            ? 'Log & Set New PR'
            : isCompound
              ? 'Log Compound Lift'
              : 'Log Accessory Lift'}
        </button>
      </div>
    </form>
  );
}

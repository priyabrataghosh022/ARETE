import { useEffect, useState } from 'react';
import { Activity, Check, Scale, Target, Trophy, X } from 'lucide-react';
import {
  DistanceUnit,
  GeneralGoals,
  LiftCategory,
  LiftGoal,
  PRRecord,
  WeightUnit,
} from '../types';
import { COMPOUND_LIFTS } from '../data/compoundLifts';
import {
  displayToKg,
  displayToKm,
  formatWeight,
  kgToDisplay,
  kmToDisplay,
  normalizeExerciseKey,
} from '../utils/calculations';

export type GoalModalMode = 'pr' | 'goal' | 'body_run';

interface GoalPRModalProps {
  open: boolean;
  initialMode: GoalModalMode;
  initialExerciseName?: string;
  initialCategory?: LiftCategory;
  selectedDate: string;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  allPRs: PRRecord[];
  liftGoals: LiftGoal[];
  generalGoals: GeneralGoals;
  onClose: () => void;
  onSavePR: (input: {
    exerciseName: string;
    category: LiftCategory;
    weightKg: number;
    reps: number;
    date: string;
  }) => void;
  onSaveGoal: (input: {
    exerciseName: string;
    category: LiftCategory;
    targetWeightKg: number;
    targetReps: number;
    targetDate?: string;
    note?: string;
  }) => void;
  onSaveGeneralGoals: (goals: GeneralGoals) => void;
}

export function GoalPRModal({
  open,
  initialMode,
  initialExerciseName,
  initialCategory,
  selectedDate,
  weightUnit,
  distanceUnit,
  allPRs,
  liftGoals,
  generalGoals,
  onClose,
  onSavePR,
  onSaveGoal,
  onSaveGeneralGoals,
}: GoalPRModalProps) {
  const [mode, setMode] = useState<GoalModalMode>(initialMode);
  const [category, setCategory] = useState<LiftCategory>(initialCategory ?? 'compound');
  const [exerciseName, setExerciseName] = useState(initialExerciseName ?? COMPOUND_LIFTS[0].name);

  // Current PR inputs
  const [prWeight, setPrWeight] = useState('');
  const [prReps, setPrReps] = useState('1');
  const [prDate, setPrDate] = useState(selectedDate);

  // Target Goal inputs
  const [goalWeight, setGoalWeight] = useState('');
  const [goalReps, setGoalReps] = useState('1');
  const [goalDate, setGoalDate] = useState('');
  const [goalNote, setGoalNote] = useState('');

  // Body & Run goals
  const [targetBw, setTargetBw] = useState('');
  const [weeklyRun, setWeeklyRun] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    const cat = initialCategory ?? 'compound';
    setCategory(cat);
    const ex = initialExerciseName || (cat === 'compound' ? COMPOUND_LIFTS[0].name : '');
    setExerciseName(ex);
    setPrDate(selectedDate);

    setTargetBw(
      generalGoals.targetBodyWeightKg
        ? String(Math.round(kgToDisplay(generalGoals.targetBodyWeightKg, weightUnit) * 10) / 10)
        : ''
    );
    setWeeklyRun(
      generalGoals.weeklyRunKm
        ? String(Math.round(kmToDisplay(generalGoals.weeklyRunKm, distanceUnit) * 10) / 10)
        : ''
    );
  }, [open, initialMode, initialExerciseName, initialCategory, selectedDate, generalGoals, weightUnit, distanceUnit]);

  // Pre-fill existing PR/goal when exercise changes
  useEffect(() => {
    if (!open || !exerciseName.trim()) return;
    const key = normalizeExerciseKey(exerciseName);
    const existingPR = allPRs.find((p) => p.exerciseKey === key);
    const existingGoal = liftGoals.find((g) => g.exerciseKey === key);

    setPrWeight(
      existingPR ? String(Math.round(kgToDisplay(existingPR.heaviestWeightKg, weightUnit) * 10) / 10) : ''
    );
    setPrReps(existingPR ? String(existingPR.heaviestReps) : '1');

    setGoalWeight(
      existingGoal ? String(Math.round(kgToDisplay(existingGoal.targetWeightKg, weightUnit) * 10) / 10) : ''
    );
    setGoalReps(existingGoal ? String(existingGoal.targetReps) : '1');
    setGoalDate(existingGoal?.targetDate ?? '');
    setGoalNote(existingGoal?.note ?? '');
  }, [open, exerciseName, allPRs, liftGoals, weightUnit]);

  if (!open) return null;

  const existingPR = exerciseName.trim()
    ? allPRs.find((p) => p.exerciseKey === normalizeExerciseKey(exerciseName))
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'body_run') {
      const bwNum = parseFloat(targetBw);
      const runNum = parseFloat(weeklyRun);
      onSaveGeneralGoals({
        targetBodyWeightKg: Number.isFinite(bwNum) && bwNum > 0 ? displayToKg(bwNum, weightUnit) : undefined,
        weeklyRunKm: Number.isFinite(runNum) && runNum > 0 ? displayToKm(runNum, distanceUnit) : undefined,
      });
      onClose();
      return;
    }

    const cleanName = exerciseName.trim();
    if (!cleanName) return;

    if (mode === 'pr') {
      const wNum = parseFloat(prWeight);
      if (!Number.isFinite(wNum) || wNum <= 0) return;
      onSavePR({
        exerciseName: cleanName,
        category,
        weightKg: displayToKg(wNum, weightUnit),
        reps: Math.max(1, parseInt(prReps || '1', 10)),
        date: prDate || selectedDate,
      });
      // Also allow saving a goal in the same step if user filled target goal
      const gwNum = parseFloat(goalWeight);
      if (Number.isFinite(gwNum) && gwNum > 0) {
        onSaveGoal({
          exerciseName: cleanName,
          category,
          targetWeightKg: displayToKg(gwNum, weightUnit),
          targetReps: Math.max(1, parseInt(goalReps || '1', 10)),
          targetDate: goalDate || undefined,
          note: goalNote || undefined,
        });
      }
      onClose();
      return;
    }

    if (mode === 'goal') {
      const gwNum = parseFloat(goalWeight);
      if (!Number.isFinite(gwNum) || gwNum <= 0) return;
      onSaveGoal({
        exerciseName: cleanName,
        category,
        targetWeightKg: displayToKg(gwNum, weightUnit),
        targetReps: Math.max(1, parseInt(goalReps || '1', 10)),
        targetDate: goalDate || undefined,
        note: goalNote || undefined,
      });
      // Optionally also save current PR if filled
      const wNum = parseFloat(prWeight);
      if (Number.isFinite(wNum) && wNum > 0 && (!existingPR || displayToKg(wNum, weightUnit) !== existingPR.heaviestWeightKg)) {
        onSavePR({
          exerciseName: cleanName,
          category,
          weightKg: displayToKg(wNum, weightUnit),
          reps: Math.max(1, parseInt(prReps || '1', 10)),
          date: prDate || selectedDate,
        });
      }
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="iron-card-accent w-full max-w-lg rounded-2xl p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              {mode === 'pr' ? (
                <Trophy className="h-5 w-5" />
              ) : mode === 'goal' ? (
                <Target className="h-5 w-5 text-sky-300" />
              ) : (
                <Scale className="h-5 w-5 text-cyan-300" />
              )}
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
                {mode === 'pr'
                  ? 'Add Current PR'
                  : mode === 'goal'
                    ? 'Set Lift Goal'
                    : 'Body & Run Goals'}
              </h2>
              <p className="text-xs text-slate-400">
                Pin your current personal record and track progress straight toward your goal.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-blue-400/20 bg-[#061121] p-1">
          {[
            { id: 'pr', label: 'Add PR', icon: Trophy },
            { id: 'goal', label: 'Set Goal', icon: Target },
            { id: 'body_run', label: 'BW & Run', icon: Activity },
          ].map((t) => {
            const Icon = t.icon;
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id as GoalModalMode)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                  active
                    ? t.id === 'pr'
                      ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/45'
                      : 'bg-blue-600/35 text-white ring-1 ring-sky-400/45'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {mode === 'body_run' ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3.5">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Scale className="h-3.5 w-3.5" /> Target Body Weight ({weightUnit})
              </label>
              <input
                type="number"
                step="0.1"
                min="20"
                max="350"
                value={targetBw}
                onChange={(e) => setTargetBw(e.target.value)}
                placeholder={weightUnit === 'kg' ? 'e.g., 78.0' : 'e.g., 172.0'}
                className="w-full rounded-xl border border-blue-400/25 bg-[#050d1a] px-3.5 py-2.5 font-mono-num text-lg font-bold text-white outline-none focus:border-sky-400"
              />
            </div>

            <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3.5">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Activity className="h-3.5 w-3.5" /> Weekly Run Mileage Goal ({distanceUnit})
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="300"
                value={weeklyRun}
                onChange={(e) => setWeeklyRun(e.target.value)}
                placeholder={distanceUnit === 'km' ? 'e.g., 30' : 'e.g., 20'}
                className="w-full rounded-xl border border-blue-400/25 bg-[#050d1a] px-3.5 py-2.5 font-mono-num text-lg font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Category toggle */}
            <div className="flex items-center gap-2">
              {(['compound', 'accessory'] as LiftCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    if (cat === 'compound' && !COMPOUND_LIFTS.some((c) => c.name === exerciseName)) {
                      setExerciseName(COMPOUND_LIFTS[0].name);
                    }
                    if (cat === 'accessory' && COMPOUND_LIFTS.some((c) => c.name === exerciseName)) {
                      setExerciseName('');
                    }
                  }}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold uppercase tracking-wider transition ${
                    category === cat
                      ? 'border-sky-400/50 bg-blue-600/25 text-white'
                      : 'border-blue-400/15 bg-[#071324] text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'compound' ? 'Compound Lift' : 'Accessory Lift'}
                </button>
              ))}
            </div>

            {/* Exercise Selector */}
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Exercise
              </label>
              {category === 'compound' ? (
                <select
                  value={exerciseName}
                  onChange={(e) => setExerciseName(e.target.value)}
                  className="w-full rounded-xl border border-blue-400/30 bg-[#061121] px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-sky-400"
                >
                  {COMPOUND_LIFTS.map((lift) => (
                    <option key={lift.id} value={lift.name}>
                      {lift.name} {lift.isCore ? '★' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={exerciseName}
                  onChange={(e) => setExerciseName(e.target.value)}
                  placeholder="Type accessory lift (e.g., Weighted Dip, Dumbbell Curl)"
                  className="w-full rounded-xl border border-blue-400/30 bg-[#061121] px-3.5 py-2.5 text-sm font-medium text-white outline-none placeholder:text-slate-500 focus:border-sky-400"
                />
              )}
              {existingPR && (
                <p className="mt-1 text-[11px] text-amber-300/90">
                  Saved PR: <span className="font-mono-num font-bold">{formatWeight(existingPR.heaviestWeightKg, weightUnit)} × {existingPR.heaviestReps}</span>
                </p>
              )}
            </div>

            {/* Current PR Inputs (primary in 'pr' mode, optional in 'goal' mode) */}
            <div
              className={`rounded-xl border p-3 ${
                mode === 'pr'
                  ? 'border-amber-400/40 bg-amber-500/5'
                  : 'border-blue-400/15 bg-[#071324]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Current PR {mode === 'goal' && <span className="font-normal text-slate-500">(optional update)</span>}
                </span>
                <input
                  type="date"
                  value={prDate}
                  onChange={(e) => setPrDate(e.target.value)}
                  className="rounded border border-blue-400/20 bg-[#050d1a] px-1.5 py-0.5 text-[10px] text-slate-300 outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 relative">
                  <input
                    type="number"
                    step={weightUnit === 'lb' ? '5' : '0.5'}
                    min="0"
                    required={mode === 'pr'}
                    value={prWeight}
                    onChange={(e) => setPrWeight(e.target.value)}
                    placeholder={weightUnit === 'kg' ? '150' : '330'}
                    className="w-full rounded-lg border border-blue-400/25 bg-[#050d1a] px-3 py-2 pr-9 font-mono-num text-base font-bold text-white outline-none focus:border-amber-400"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase text-amber-300">
                    {weightUnit}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={prReps}
                    onChange={(e) => setPrReps(e.target.value)}
                    className="w-full rounded-lg border border-blue-400/25 bg-[#050d1a] px-2 py-2 pr-9 font-mono-num text-base font-bold text-white outline-none focus:border-amber-400"
                  />
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                    rep
                  </span>
                </div>
              </div>
            </div>

            {/* Target Goal Inputs (primary in 'goal' mode, optional in 'pr' mode) */}
            <div
              className={`rounded-xl border p-3 ${
                mode === 'goal'
                  ? 'border-sky-400/45 bg-blue-600/10'
                  : 'border-blue-400/15 bg-[#071324]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Target Goal {mode === 'pr' && <span className="font-normal text-slate-500">(optional)</span>}
                </span>
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="rounded border border-blue-400/20 bg-[#050d1a] px-1.5 py-0.5 text-[10px] text-slate-300 outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 relative">
                  <input
                    type="number"
                    step={weightUnit === 'lb' ? '5' : '0.5'}
                    min="0"
                    required={mode === 'goal'}
                    value={goalWeight}
                    onChange={(e) => setGoalWeight(e.target.value)}
                    placeholder={weightUnit === 'kg' ? '180' : '405'}
                    className="w-full rounded-lg border border-blue-400/25 bg-[#050d1a] px-3 py-2 pr-9 font-mono-num text-base font-bold text-white outline-none focus:border-sky-400"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase text-sky-300">
                    {weightUnit}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={goalReps}
                    onChange={(e) => setGoalReps(e.target.value)}
                    className="w-full rounded-lg border border-blue-400/25 bg-[#050d1a] px-2 py-2 pr-9 font-mono-num text-base font-bold text-white outline-none focus:border-sky-400"
                  />
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                    rep
                  </span>
                </div>
              </div>
              <input
                type="text"
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                placeholder="Optional note (e.g., 2× BW milestone, competition target)"
                className="mt-2 w-full rounded-lg border border-blue-400/20 bg-[#050d1a] px-2.5 py-1.5 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-sky-400"
              />
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110 ${
              mode === 'pr'
                ? 'bg-gradient-to-r from-amber-500 to-blue-600 shadow-amber-500/25'
                : 'bg-gradient-to-r from-blue-600 to-sky-500 shadow-blue-600/30'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {mode === 'pr' ? 'Save Current PR' : mode === 'goal' ? 'Save Goal' : 'Save Goals'}
          </button>
        </div>
      </form>
    </div>
  );
}

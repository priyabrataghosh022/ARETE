import { useMemo, useState } from 'react';
import { Dumbbell, Layers, Trash2, Trophy } from 'lucide-react';
import {
  BodyWeightEntry,
  LiftCategory,
  LiftGoal,
  ManualPR,
  PRRecord,
  WeightUnit,
  WorkoutEntry,
} from '../types';
import {
  calculateBwRatio,
  computeExercisePRs,
  formatDateShort,
  formatVolume,
  formatWeight,
  getRatioTier,
  normalizeExerciseKey,
} from '../utils/calculations';
import { WeightQuickBar } from './WeightQuickBar';
import { PRLeaderboard } from './PRLeaderboard';
import { LiftLogger } from './LiftLogger';
import { GoalModalMode } from './GoalPRModal';

interface WorkoutsViewProps {
  selectedDate: string;
  workouts: WorkoutEntry[];
  bodyWeights: BodyWeightEntry[];
  manualPRs: ManualPR[];
  liftGoals: LiftGoal[];
  currentBwInfo: { weightKg: number | null; isExact: boolean; sourceDate: string | null };
  weightUnit: WeightUnit;
  autoScaleWeightByReps: boolean;
  onToggleAutoScale: (val: boolean) => void;
  onSaveBodyWeight: (date: string, weightKg: number) => void;
  onLogWorkout: (
    entry: Omit<WorkoutEntry, 'id' | 'createdAt' | 'totalVolumeKg' | 'topWeightKg' | 'est1RMKg'>
  ) => void;
  onDeleteWorkout: (id: string) => void;
  onOpenGoalModal: (mode: GoalModalMode, exerciseName?: string, category?: LiftCategory) => void;
  initialSection?: 'both' | 'compound' | 'accessory';
}

export function WorkoutsView({
  selectedDate,
  workouts,
  bodyWeights,
  manualPRs,
  liftGoals,
  currentBwInfo,
  weightUnit,
  autoScaleWeightByReps,
  onToggleAutoScale,
  onSaveBodyWeight,
  onLogWorkout,
  onDeleteWorkout,
  onOpenGoalModal,
  initialSection = 'both',
}: WorkoutsViewProps) {
  const [sectionMode, setSectionMode] = useState<'both' | 'compound' | 'accessory'>(initialSection);
  const [pickCompound, setPickCompound] = useState<string | null>(null);
  const [pickAccessory, setPickAccessory] = useState<string | null>(null);

  const allPRs = useMemo(
    () => computeExercisePRs(workouts, bodyWeights, undefined, manualPRs),
    [workouts, bodyWeights, manualPRs]
  );
  const compoundPRs = useMemo(() => allPRs.filter((p) => p.category === 'compound'), [allPRs]);
  const accessoryPRs = useMemo(() => allPRs.filter((p) => p.category === 'accessory'), [allPRs]);

  const pastAccessoryNames = useMemo(() => {
    const names = new Set<string>();
    workouts.filter((w) => w.category === 'accessory').forEach((w) => names.add(w.exerciseName));
    return Array.from(names);
  }, [workouts]);

  const dayWorkouts = useMemo(
    () => workouts.filter((w) => w.date === selectedDate),
    [workouts, selectedDate]
  );

  const dayCompounds = useMemo(() => {
    return dayWorkouts
      .filter((w) => w.category === 'compound')
      .sort((a, b) => {
        const prA = compoundPRs.find((p) => p.exerciseKey === normalizeExerciseKey(a.exerciseName));
        const prB = compoundPRs.find((p) => p.exerciseKey === normalizeExerciseKey(b.exerciseName));
        const isPRA = prA && a.topWeightKg >= prA.heaviestWeightKg ? 1 : 0;
        const isPRB = prB && b.topWeightKg >= prB.heaviestWeightKg ? 1 : 0;
        if (isPRA !== isPRB) return isPRB - isPRA;
        return b.createdAt - a.createdAt;
      });
  }, [dayWorkouts, compoundPRs]);

  const dayAccessories = useMemo(() => {
    return dayWorkouts
      .filter((w) => w.category === 'accessory')
      .sort((a, b) => {
        const prA = accessoryPRs.find((p) => p.exerciseKey === normalizeExerciseKey(a.exerciseName));
        const prB = accessoryPRs.find((p) => p.exerciseKey === normalizeExerciseKey(b.exerciseName));
        const isPRA = prA && a.topWeightKg >= prA.heaviestWeightKg ? 1 : 0;
        const isPRB = prB && b.topWeightKg >= prB.heaviestWeightKg ? 1 : 0;
        if (isPRA !== isPRB) return isPRB - isPRA;
        return b.createdAt - a.createdAt;
      });
  }, [dayWorkouts, accessoryPRs]);

  const renderSessionList = (entries: WorkoutEntry[], prList: PRRecord[], label: string) => (
    <div className="iron-card rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">
          {formatDateShort(selectedDate)} · {label} ({entries.length})
        </h3>
        <span className="font-mono-num text-xs font-semibold text-sky-300">
          Vol: {formatVolume(entries.reduce((s, e) => s + e.totalVolumeKg, 0), weightUnit)}
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-blue-400/20 bg-[#061121]/50 py-5 text-center text-xs text-slate-400">
          No {label.toLowerCase()} logged for {formatDateShort(selectedDate)} yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry) => {
            const pr = prList.find((p) => p.exerciseKey === normalizeExerciseKey(entry.exerciseName));
            const isPR = pr && entry.topWeightKg >= pr.heaviestWeightKg && entry.topWeightKg > 0;
            const bwToUse = entry.bodyWeightKgAtLog ?? currentBwInfo.weightKg;
            const ratio = calculateBwRatio(entry.topWeightKg, bwToUse);
            const tier = getRatioTier(ratio, entry.category);
            return (
              <div
                key={entry.id}
                className={`rounded-xl border p-3 transition ${
                  isPR
                    ? 'border-amber-400/40 bg-gradient-to-r from-[#132442] to-[#261f14]/80'
                    : 'border-blue-400/20 bg-[#071324]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{entry.exerciseName}</span>
                      {isPR && (
                        <span className="flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-2 py-px text-[10px] font-bold uppercase text-amber-300">
                          <Trophy className="h-2.5 w-2.5" /> PR
                        </span>
                      )}
                      {ratio !== null && (
                        <span className={`rounded border px-1.5 py-px font-mono-num text-[10px] font-bold ${tier.colorClass}`}>
                          {ratio.toFixed(1)}% BW
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {entry.sets.map((s, idx) => (
                        <span
                          key={s.id}
                          className="rounded-md border border-blue-400/15 bg-[#0c1d36] px-2 py-0.5 font-mono-num text-[11px] text-slate-200"
                        >
                          <span className="text-sky-400">S{idx + 1}:</span>{' '}
                          {formatWeight(s.weightKg, weightUnit)} × {s.reps}
                        </span>
                      ))}
                    </div>
                    {entry.notes && <p className="mt-1.5 text-[11px] italic text-slate-400">“{entry.notes}”</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-bold text-sky-300">
                        {formatVolume(entry.totalVolumeKg, weightUnit)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        1RM est: {formatWeight(entry.est1RMKg, weightUnit)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(entry.id)}
                      title="Delete entry"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Daily Body Weight Quick Bar */}
      <WeightQuickBar
        selectedDate={selectedDate}
        bodyWeightKg={currentBwInfo.weightKg}
        isExact={currentBwInfo.isExact}
        sourceDate={currentBwInfo.sourceDate}
        weightUnit={weightUnit}
        onSaveBodyWeight={onSaveBodyWeight}
      />

      {/* Two-Part Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
            Strength Training
          </h1>
          <p className="text-xs text-slate-400">
            Two-part system: Athletic Compound Lifts &amp; Custom Accessory Lifts with automatic PR pinning.
          </p>
        </div>
        <div className="flex rounded-xl border border-blue-400/25 bg-[#081326] p-1">
          {[
            { id: 'both', label: 'Both Parts', icon: Layers },
            { id: 'compound', label: '1. Compound Lifts', icon: Dumbbell },
            { id: 'accessory', label: '2. Accessory Lifts', icon: Dumbbell },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sectionMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionMode(tab.id as 'both' | 'compound' | 'accessory')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">
                  {tab.id === 'both' ? 'Both' : tab.id === 'compound' ? 'Compounds' : 'Accessory'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PART 1: COMPOUND LIFTS */}
      {(sectionMode === 'both' || sectionMode === 'compound') && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-l-4 border-sky-400 pl-3">
            <span className="font-display text-xl font-extrabold uppercase tracking-wider text-sky-300">
              Part 1 · Compound Lifts
            </span>
            <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-200">
              Core 5 + Athletic Library
            </span>
          </div>

          <PRLeaderboard
            title="Compound Lift PRs"
            subtitle="Click any PR card to load it directly into the auto-calculator below."
            prs={compoundPRs}
            liftGoals={liftGoals}
            weightUnit={weightUnit}
            currentBodyWeightKg={currentBwInfo.weightKg}
            onSelectExercise={(name) => setPickCompound(name)}
            onOpenAddPR={() => onOpenGoalModal('pr', undefined, 'compound')}
            onOpenSetGoal={() => onOpenGoalModal('goal', undefined, 'compound')}
          />

          <LiftLogger
            category="compound"
            selectedDate={selectedDate}
            weightUnit={weightUnit}
            autoScaleWeightByReps={autoScaleWeightByReps}
            onToggleAutoScale={onToggleAutoScale}
            bodyWeightKg={currentBwInfo.weightKg}
            allPRs={allPRs}
            pastExerciseNames={[]}
            externalSelectedExercise={pickCompound}
            onConsumeExternalExercise={() => setPickCompound(null)}
            onLogWorkout={onLogWorkout}
          />

          {renderSessionList(dayCompounds, compoundPRs, 'Compound Lifts')}
        </div>
      )}

      {/* Divider when stacked */}
      {sectionMode === 'both' && <div className="my-2 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />}

      {/* PART 2: ACCESSORY LIFTS */}
      {(sectionMode === 'both' || sectionMode === 'accessory') && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-l-4 border-indigo-400 pl-3">
            <span className="font-display text-xl font-extrabold uppercase tracking-wider text-indigo-300">
              Part 2 · Accessory Lifts
            </span>
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-200">
              Custom Free-Text · Auto PRs
            </span>
          </div>

          <PRLeaderboard
            title="Accessory Lift PRs"
            subtitle="Your best accessory lifts stay pinned right on top — click any card to reload it."
            prs={accessoryPRs}
            liftGoals={liftGoals}
            weightUnit={weightUnit}
            currentBodyWeightKg={currentBwInfo.weightKg}
            onSelectExercise={(name) => setPickAccessory(name)}
            onOpenAddPR={() => onOpenGoalModal('pr', undefined, 'accessory')}
            onOpenSetGoal={() => onOpenGoalModal('goal', undefined, 'accessory')}
          />

          <LiftLogger
            category="accessory"
            selectedDate={selectedDate}
            weightUnit={weightUnit}
            autoScaleWeightByReps={autoScaleWeightByReps}
            onToggleAutoScale={onToggleAutoScale}
            bodyWeightKg={currentBwInfo.weightKg}
            allPRs={allPRs}
            pastExerciseNames={pastAccessoryNames}
            externalSelectedExercise={pickAccessory}
            onConsumeExternalExercise={() => setPickAccessory(null)}
            onLogWorkout={onLogWorkout}
          />

          {renderSessionList(dayAccessories, accessoryPRs, 'Accessory Lifts')}
        </div>
      )}
    </div>
  );
}

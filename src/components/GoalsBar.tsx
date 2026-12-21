import { Activity, CheckCircle2, Plus, Scale, Target, Trash2, Trophy } from 'lucide-react';
import {
  DistanceUnit,
  GeneralGoals,
  LiftGoal,
  PRRecord,
  RunEntry,
  WeightUnit,
} from '../types';
import {
  formatDistance,
  formatWeight,
  localDateISO,
  normalizeExerciseKey,
} from '../utils/calculations';

interface GoalsBarProps {
  liftGoals: LiftGoal[];
  generalGoals: GeneralGoals;
  allPRs: PRRecord[];
  runs: RunEntry[];
  currentBodyWeightKg: number | null;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  onOpenSetGoal: (exerciseName?: string) => void;
  onOpenAddPR: (exerciseName?: string) => void;
  onOpenBodyRunGoals: () => void;
  onDeleteGoal: (id: string) => void;
}

export function GoalsBar({
  liftGoals,
  generalGoals,
  allPRs,
  runs,
  currentBodyWeightKg,
  weightUnit,
  distanceUnit,
  onOpenSetGoal,
  onOpenAddPR,
  onOpenBodyRunGoals,
  onDeleteGoal,
}: GoalsBarProps) {
  // Weekly run mileage (last 7 days inclusive)
  const cutoffIso = localDateISO(-6);
  const weekRunKm = runs
    .filter((r) => r.date >= cutoffIso)
    .reduce((sum, r) => sum + r.distanceKm, 0);

  return (
    <section className="iron-card-accent rounded-2xl p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/40 bg-blue-500/20 text-sky-300">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
              My Goals &amp; PR Bar
            </h2>
            <p className="text-xs text-slate-400">
              Set target lift goals, add your current PRs, and watch every bar fill up automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddPR()}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
          >
            <Trophy className="h-3.5 w-3.5" />
            Add Current PR
          </button>
          <button
            type="button"
            onClick={() => onOpenSetGoal()}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" />
            Set Goal
          </button>
        </div>
      </div>

      {/* Lift Goal Progress Cards */}
      {liftGoals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-blue-400/25 bg-[#061121]/60 px-4 py-5 text-center text-xs text-slate-400">
          No lift goals set yet — click <strong className="text-sky-300">Set Goal</strong> or{' '}
          <strong className="text-amber-300">Add Current PR</strong> to start tracking your targets.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {liftGoals.map((goal) => {
            const pr = allPRs.find((p) => p.exerciseKey === normalizeExerciseKey(goal.exerciseName));
            const currentKg = pr?.heaviestWeightKg ?? 0;
            const pct = goal.targetWeightKg > 0 ? Math.min(100, (currentKg / goal.targetWeightKg) * 100) : 0;
            const hit = currentKg >= goal.targetWeightKg && goal.targetWeightKg > 0;
            const remainingKg = Math.max(0, goal.targetWeightKg - currentKg);

            return (
              <div
                key={goal.id}
                className={`rounded-xl border p-3.5 transition ${
                  hit
                    ? 'border-amber-400/50 bg-gradient-to-br from-[#192f54] to-[#322410]/80'
                    : 'border-blue-400/20 bg-[#071324]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {hit ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      ) : (
                        <Target className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      )}
                      <span className="truncate text-xs font-bold text-white">{goal.exerciseName}</span>
                    </div>
                    {goal.note && <p className="mt-0.5 truncate text-[10px] text-slate-400">{goal.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenAddPR(goal.exerciseName)}
                      title="Update current PR"
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 transition hover:bg-amber-500/20"
                    >
                      PR
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      title="Remove goal"
                      className="rounded p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-display text-2xl font-extrabold leading-none text-white">
                      {currentKg > 0 ? formatWeight(currentKg, weightUnit, false) : '0'}
                    </span>
                    <span className="mx-1 text-xs text-slate-500">/</span>
                    <span className="font-mono-num text-sm font-bold text-sky-300">
                      {formatWeight(goal.targetWeightKg, weightUnit)}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      hit ? 'text-amber-300' : 'text-cyan-300'
                    }`}
                  >
                    {pct.toFixed(0)}%
                  </span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      hit
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                        : 'bg-gradient-to-r from-blue-600 via-sky-400 to-cyan-300'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    {hit
                      ? 'Goal achieved!'
                      : `${formatWeight(remainingKg, weightUnit)} to go`}
                  </span>
                  <span>{goal.targetDate ? `Target: ${goal.targetDate}` : `Target × ${goal.targetReps}`}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Body Weight & Weekly Run Goal Mini Bars */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenBodyRunGoals}
          className="flex items-center justify-between gap-3 rounded-xl border border-blue-400/20 bg-[#071324]/90 px-3.5 py-2.5 text-left transition hover:border-sky-400/45"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Scale className="h-4 w-4 shrink-0 text-sky-400" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-300">Body Weight Goal</span>
                <span className="font-mono-num font-bold text-sky-300">
                  {generalGoals.targetBodyWeightKg
                    ? `${currentBodyWeightKg ? formatWeight(currentBodyWeightKg, weightUnit) : '—'} → ${formatWeight(generalGoals.targetBodyWeightKg, weightUnit)}`
                    : 'Tap to set'}
                </span>
              </div>
              {generalGoals.targetBodyWeightKg && currentBodyWeightKg && (
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          8,
                          100 -
                            (Math.abs(currentBodyWeightKg - generalGoals.targetBodyWeightKg) /
                              generalGoals.targetBodyWeightKg) *
                              500
                        )
                      )}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenBodyRunGoals}
          className="flex items-center justify-between gap-3 rounded-xl border border-blue-400/20 bg-[#071324]/90 px-3.5 py-2.5 text-left transition hover:border-cyan-400/45"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Activity className="h-4 w-4 shrink-0 text-cyan-400" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-300">Weekly Run Goal</span>
                <span className="font-mono-num font-bold text-cyan-300">
                  {generalGoals.weeklyRunKm
                    ? `${formatDistance(weekRunKm, distanceUnit)} / ${formatDistance(generalGoals.weeklyRunKm, distanceUnit)}`
                    : 'Tap to set'}
                </span>
              </div>
              {generalGoals.weeklyRunKm && (
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-sky-300"
                    style={{
                      width: `${Math.min(100, (weekRunKm / generalGoals.weeklyRunKm) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </button>
      </div>
    </section>
  );
}

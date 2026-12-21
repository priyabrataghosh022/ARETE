import { Crown, Flame, Plus, Target, Trophy } from 'lucide-react';
import { LiftGoal, PRRecord, WeightUnit } from '../types';
import { formatDateShort, formatWeight, getRatioTier, normalizeExerciseKey } from '../utils/calculations';

interface PRLeaderboardProps {
  title: string;
  subtitle: string;
  prs: PRRecord[];
  liftGoals?: LiftGoal[];
  weightUnit: WeightUnit;
  currentBodyWeightKg: number | null;
  onSelectExercise?: (name: string) => void;
  onOpenAddPR?: () => void;
  onOpenSetGoal?: () => void;
  maxItems?: number;
}

export function PRLeaderboard({
  title,
  subtitle,
  prs,
  liftGoals = [],
  weightUnit,
  currentBodyWeightKg,
  onSelectExercise,
  onOpenAddPR,
  onOpenSetGoal,
  maxItems = 8,
}: PRLeaderboardProps) {
  const shown = prs.slice(0, maxItems);

  return (
    <section className="pr-glow-card rounded-2xl p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/20 text-amber-300 shadow-[0_0_20px_-6px_rgba(245,158,11,0.7)]">
            <Trophy className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white">
                {title}
              </h3>
              <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Auto-Pinned Top
              </span>
            </div>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {prs.length > 0 && (
            <div className="hidden font-mono-num text-xs font-semibold text-amber-300/90 sm:block">
              {prs.length} PR{prs.length === 1 ? '' : 's'}
            </div>
          )}
          {onOpenAddPR && (
            <button
              type="button"
              onClick={onOpenAddPR}
              className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25"
            >
              <Plus className="h-3 w-3" /> Add PR
            </button>
          )}
          {onOpenSetGoal && (
            <button
              type="button"
              onClick={onOpenSetGoal}
              className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-blue-600/25 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-200 transition hover:bg-blue-600/40"
            >
              <Target className="h-3 w-3" /> Set Goal
            </button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-blue-400/25 bg-[#081222]/60 px-4 py-6 text-center text-xs text-slate-400">
          Log a lift below or click <strong className="text-amber-300">Add PR</strong> — your heaviest weight and estimated 1RM PR will automatically pin right here at the top.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((pr, idx) => {
            const liveRatio =
              currentBodyWeightKg && currentBodyWeightKg > 0
                ? (pr.heaviestWeightKg / currentBodyWeightKg) * 100
                : pr.bwRatioAtPR;
            const tier = getRatioTier(liveRatio, pr.category);
            const goal = liftGoals.find((g) => g.exerciseKey === normalizeExerciseKey(pr.exerciseName));
            const goalPct =
              goal && goal.targetWeightKg > 0
                ? Math.min(100, (pr.heaviestWeightKg / goal.targetWeightKg) * 100)
                : null;
            return (
              <button
                key={pr.exerciseKey}
                type="button"
                onClick={() => onSelectExercise?.(pr.exerciseName)}
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  idx === 0
                    ? 'border-amber-400/45 bg-gradient-to-br from-[#192f54] to-[#2a2013]/80 hover:border-amber-300'
                    : 'border-blue-400/25 bg-[#091527]/85 hover:border-sky-400/50 hover:bg-[#0e1f3a]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {idx === 0 ? (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : (
                      <Flame className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    )}
                    <span className="truncate text-xs font-bold text-slate-100 group-hover:text-sky-200">
                      {pr.exerciseName}
                    </span>
                  </div>
                  <span className={`shrink-0 rounded border px-1.5 py-px text-[9px] font-bold uppercase ${tier.colorClass}`}>
                    {tier.label}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-display text-2xl font-extrabold leading-none text-white">
                      {formatWeight(pr.heaviestWeightKg, weightUnit, false)}
                    </span>
                    <span className="ml-1 text-[11px] font-semibold uppercase text-sky-300">
                      {weightUnit} × {pr.heaviestReps}
                    </span>
                  </div>
                  {liveRatio !== null && (
                    <span className="font-mono-num text-xs font-bold text-amber-300">
                      {liveRatio.toFixed(0)}% BW
                    </span>
                  )}
                </div>

                {goal && goalPct !== null && (
                  <div className="mt-2">
                    <div className="mb-0.5 flex items-center justify-between text-[9px] text-slate-400">
                      <span>Goal: {formatWeight(goal.targetWeightKg, weightUnit)}</span>
                      <span className="font-mono-num font-bold text-sky-300">{goalPct.toFixed(0)}%</span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          goalPct >= 100
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                            : 'bg-gradient-to-r from-blue-500 to-cyan-300'
                        }`}
                        style={{ width: `${goalPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[10px] text-slate-400">
                  <span>
                    Est 1RM:{' '}
                    <span className="font-mono-num font-semibold text-slate-200">
                      {formatWeight(pr.bestEst1RMKg, weightUnit)}
                    </span>
                  </span>
                  <span>{formatDateShort(pr.heaviestDate)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

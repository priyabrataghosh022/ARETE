import { useMemo, useState } from 'react';
import {
  Activity,
  Dumbbell,
  Scale,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  BodyWeightEntry,
  DistanceUnit,
  ManualPR,
  RunEntry,
  WeightUnit,
  WorkoutEntry,
} from '../types';
import {
  calculateBwRatio,
  computeExercisePRs,
  formatDateFull,
  formatDateShort,
  formatDistance,
  formatDuration,
  formatPace,
  formatVolume,
  formatWeight,
  getBodyWeightForDate,
  getRatioTier,
  normalizeExerciseKey,
  RUN_TYPE_META,
} from '../utils/calculations';

interface WorkoutLogViewProps {
  workouts: WorkoutEntry[];
  runs: RunEntry[];
  bodyWeights: BodyWeightEntry[];
  manualPRs: ManualPR[];
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  onDeleteWorkout: (id: string) => void;
  onDeleteRun: (id: string) => void;
  onJumpToDate: (date: string) => void;
}

type LogFilter = 'all' | 'compound' | 'accessory' | 'runs' | 'prs';

export function WorkoutLogView({
  workouts,
  runs,
  bodyWeights,
  manualPRs,
  weightUnit,
  distanceUnit,
  onDeleteWorkout,
  onDeleteRun,
  onJumpToDate,
}: WorkoutLogViewProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [search, setSearch] = useState('');

  const allPRs = useMemo(
    () => computeExercisePRs(workouts, bodyWeights, undefined, manualPRs),
    [workouts, bodyWeights, manualPRs]
  );

  const isWorkoutPR = (w: WorkoutEntry) => {
    const pr = allPRs.find((p) => p.exerciseKey === normalizeExerciseKey(w.exerciseName));
    return Boolean(pr && w.topWeightKg >= pr.heaviestWeightKg && w.topWeightKg > 0);
  };

  // Group all entries by date descending
  const groupedDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dates = new Set<string>();
    workouts.forEach((w) => dates.add(w.date));
    runs.forEach((r) => dates.add(r.date));

    const sortedDates = Array.from(dates).sort((a, b) => b.localeCompare(a));

    return sortedDates
      .map((date) => {
        let dayWorkouts = workouts.filter((w) => w.date === date);
        let dayRuns = runs.filter((r) => r.date === date);

        if (filter === 'compound') {
          dayWorkouts = dayWorkouts.filter((w) => w.category === 'compound');
          dayRuns = [];
        } else if (filter === 'accessory') {
          dayWorkouts = dayWorkouts.filter((w) => w.category === 'accessory');
          dayRuns = [];
        } else if (filter === 'runs') {
          dayWorkouts = [];
        } else if (filter === 'prs') {
          dayWorkouts = dayWorkouts.filter(isWorkoutPR);
          dayRuns = [];
        }

        if (q) {
          dayWorkouts = dayWorkouts.filter(
            (w) =>
              w.exerciseName.toLowerCase().includes(q) ||
              (w.notes ?? '').toLowerCase().includes(q)
          );
          dayRuns = dayRuns.filter(
            (r) =>
              RUN_TYPE_META[r.type].label.toLowerCase().includes(q) ||
              (r.notes ?? '').toLowerCase().includes(q) ||
              (r.splitsNote ?? '').toLowerCase().includes(q)
          );
        }

        // Pin PRs to top within each day's lifts!
        dayWorkouts.sort((a, b) => {
          const pa = isWorkoutPR(a) ? 1 : 0;
          const pb = isWorkoutPR(b) ? 1 : 0;
          if (pa !== pb) return pb - pa;
          return b.createdAt - a.createdAt;
        });

        const bw = getBodyWeightForDate(bodyWeights, date);
        const totalVolumeKg = dayWorkouts.reduce((sum, w) => sum + w.totalVolumeKg, 0);
        const totalSets = dayWorkouts.reduce((sum, w) => sum + w.sets.length, 0);
        const totalRunKm = dayRuns.reduce((sum, r) => sum + r.distanceKm, 0);

        return {
          date,
          dayWorkouts,
          dayRuns,
          bw,
          totalVolumeKg,
          totalSets,
          totalRunKm,
        };
      })
      .filter((d) => d.dayWorkouts.length > 0 || d.dayRuns.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workouts, runs, bodyWeights, filter, search, allPRs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
            Master Workout Log
          </h1>
          <p className="text-xs text-slate-400">
            Every compound lift, accessory lift, run, and daily weight — PRs automatically pinned on top.
          </p>
        </div>
        <div className="font-mono-num text-xs font-semibold text-sky-300">
          {groupedDays.length} active day{groupedDays.length === 1 ? '' : 's'} shown
        </div>
      </div>

      {/* Search + Filter Bar */}
      <div className="iron-card flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercise, run type, or note..."
            className="w-full rounded-xl border border-blue-400/20 bg-[#061121] py-2 pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-500 focus:border-sky-400"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'compound', label: 'Compounds' },
            { id: 'accessory', label: 'Accessories' },
            { id: 'runs', label: 'Runs' },
            { id: 'prs', label: 'PRs Only' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as LogFilter)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                filter === f.id
                  ? f.id === 'prs'
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-sky-400 bg-blue-600/30 text-white'
                  : 'border-blue-400/20 bg-[#071324] text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Day Cards */}
      {groupedDays.length === 0 ? (
        <div className="iron-card rounded-2xl py-12 text-center">
          <p className="text-sm font-semibold text-slate-300">No matching logs found.</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing the filter or logging a workout or run.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedDays.map((day) => (
            <section key={day.date} className="iron-card overflow-hidden rounded-2xl">
              {/* Day Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-400/15 bg-[#09182f] px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => onJumpToDate(day.date)}
                  className="text-left transition hover:text-sky-300"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
                      {formatDateShort(day.date)}
                    </span>
                    <span className="text-xs text-slate-400">{formatDateFull(day.date)}</span>
                  </div>
                </button>
                <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                  {day.bw.weightKg && (
                    <span className="flex items-center gap-1 rounded-full border border-blue-400/25 bg-blue-500/10 px-2.5 py-0.5 font-mono-num font-semibold text-sky-200">
                      <Scale className="h-3 w-3 text-sky-400" />
                      {formatWeight(day.bw.weightKg, weightUnit)}
                    </span>
                  )}
                  {day.totalVolumeKg > 0 && (
                    <span className="flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 font-mono-num font-semibold text-sky-300">
                      <Dumbbell className="h-3 w-3" />
                      {day.totalSets} sets · {formatVolume(day.totalVolumeKg, weightUnit)}
                    </span>
                  )}
                  {day.totalRunKm > 0 && (
                    <span className="flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 font-mono-num font-semibold text-cyan-300">
                      <Activity className="h-3 w-3" />
                      {formatDistance(day.totalRunKm, distanceUnit)}
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-blue-400/10 p-3 sm:p-4 space-y-2">
                {day.dayWorkouts.map((w) => {
                  const prFlag = isWorkoutPR(w);
                  const bwToUse = w.bodyWeightKgAtLog ?? day.bw.weightKg;
                  const ratio = calculateBwRatio(w.topWeightKg, bwToUse);
                  const tier = getRatioTier(ratio, w.category);
                  return (
                    <div
                      key={w.id}
                      className={`rounded-xl border p-3 ${
                        prFlag
                          ? 'border-amber-400/35 bg-gradient-to-r from-[#132442] to-[#241d12]/70'
                          : 'border-blue-400/15 bg-[#071324]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">{w.exerciseName}</span>
                            <span
                              className={`rounded border px-1.5 py-px text-[9px] font-bold uppercase ${
                                w.category === 'compound'
                                  ? 'border-sky-400/35 bg-sky-500/15 text-sky-300'
                                  : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-300'
                              }`}
                            >
                              {w.category}
                            </span>
                            {prFlag && (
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
                            {w.sets.map((s, idx) => (
                              <span
                                key={s.id}
                                className="rounded bg-[#0d1f3a] px-2 py-0.5 font-mono-num text-[11px] text-slate-200"
                              >
                                <span className="text-sky-400">S{idx + 1}:</span>{' '}
                                {formatWeight(s.weightKg, weightUnit)} × {s.reps}
                              </span>
                            ))}
                          </div>
                          {w.notes && <p className="mt-1 text-[11px] italic text-slate-400">“{w.notes}”</p>}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="font-mono-num text-sm font-bold text-sky-300">
                              {formatVolume(w.totalVolumeKg, weightUnit)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Est 1RM: {formatWeight(w.est1RMKg, weightUnit)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteWorkout(w.id)}
                            title="Delete lift"
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {day.dayRuns.map((r) => {
                  const meta = RUN_TYPE_META[r.type];
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-400/15 bg-[#07162b] p-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-white">
                            {formatDistance(r.distanceKm, distanceUnit)}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono-num text-xs text-slate-300">
                            {formatDuration(r.durationSec)}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono-num text-xs font-bold text-sky-300">
                            {formatPace(r.distanceKm, r.durationSec, distanceUnit)}
                          </span>
                        </div>
                        {r.splitsNote && <div className="text-[11px] text-sky-200/90">{r.splitsNote}</div>}
                        {r.notes && <div className="text-[11px] italic text-slate-400">“{r.notes}”</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteRun(r.id)}
                        title="Delete run"
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

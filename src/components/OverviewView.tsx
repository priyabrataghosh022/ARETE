import { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Dumbbell,
  Flame,
  Scale,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AppTab,
  BodyWeightEntry,
  DistanceUnit,
  GeneralGoals,
  LiftGoal,
  ManualPR,
  RunEntry,
  WeightUnit,
  WorkoutEntry,
} from '../types';
import {
  computeExercisePRs,
  formatDateShort,
  formatDistance,
  formatVolume,
  formatWeight,
  kgToDisplay,
  localDateISO,
  RUN_TYPE_META,
  RUN_TYPES,
} from '../utils/calculations';
import { WeightQuickBar } from './WeightQuickBar';
import { PRLeaderboard } from './PRLeaderboard';
import { GoalsBar } from './GoalsBar';
import { GoalModalMode } from './GoalPRModal';

interface OverviewViewProps {
  selectedDate: string;
  workouts: WorkoutEntry[];
  runs: RunEntry[];
  bodyWeights: BodyWeightEntry[];
  manualPRs: ManualPR[];
  liftGoals: LiftGoal[];
  generalGoals: GeneralGoals;
  currentBwInfo: { weightKg: number | null; isExact: boolean; sourceDate: string | null };
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  onSaveBodyWeight: (date: string, weightKg: number) => void;
  onDeleteGoal: (id: string) => void;
  onOpenGoalModal: (mode: GoalModalMode, exerciseName?: string) => void;
  onNavigate: (tab: AppTab, workoutSection?: 'both' | 'compound' | 'accessory') => void;
}

export function OverviewView({
  selectedDate,
  workouts,
  runs,
  bodyWeights,
  manualPRs,
  liftGoals,
  generalGoals,
  currentBwInfo,
  weightUnit,
  distanceUnit,
  onSaveBodyWeight,
  onDeleteGoal,
  onOpenGoalModal,
  onNavigate,
}: OverviewViewProps) {
  const dayWorkouts = useMemo(() => workouts.filter((w) => w.date === selectedDate), [workouts, selectedDate]);
  const dayRuns = useMemo(() => runs.filter((r) => r.date === selectedDate), [runs, selectedDate]);

  const dayVolumeKg = dayWorkouts.reduce((s, w) => s + w.totalVolumeKg, 0);
  const daySets = dayWorkouts.reduce((s, w) => s + w.sets.length, 0);
  const dayRunKm = dayRuns.reduce((s, r) => s + r.distanceKm, 0);

  const totalRunKm = useMemo(() => runs.reduce((s, r) => s + r.distanceKm, 0), [runs]);
  const allPRs = useMemo(
    () => computeExercisePRs(workouts, bodyWeights, undefined, manualPRs),
    [workouts, bodyWeights, manualPRs]
  );

  // 14-day Volume bar chart
  const volumeChartData = useMemo(() => {
    const arr: Array<{ date: string; volume: number }> = [];
    for (let i = -13; i <= 0; i++) {
      const iso = localDateISO(i);
      const volKg = workouts
        .filter((w) => w.date === iso)
        .reduce((sum, w) => sum + w.totalVolumeKg, 0);
      arr.push({
        date: formatDateShort(iso).replace('Today', 'Now'),
        volume: Math.round(kgToDisplay(volKg, weightUnit)),
      });
    }
    return arr;
  }, [workouts, weightUnit]);

  const runCounts = useMemo(() => {
    const res = { easy: 0, tempo: 0, interval: 0, long: 0 };
    const dist = { easy: 0, tempo: 0, interval: 0, long: 0 };
    for (const r of runs) {
      res[r.type] += 1;
      dist[r.type] += r.distanceKm;
    }
    return { res, dist };
  }, [runs]);

  return (
    <div className="space-y-5">
      {/* Daily BW Check-in */}
      <WeightQuickBar
        selectedDate={selectedDate}
        bodyWeightKg={currentBwInfo.weightKg}
        isExact={currentBwInfo.isExact}
        sourceDate={currentBwInfo.sourceDate}
        weightUnit={weightUnit}
        onSaveBodyWeight={onSaveBodyWeight}
      />

      {/* Hero KPI Row */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="iron-card-accent rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              {formatDateShort(selectedDate)} Volume
            </span>
            <Dumbbell className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-1.5 font-display text-4xl font-extrabold leading-none text-white">
            {formatVolume(dayVolumeKg, weightUnit).split(' ')[0]}
            <span className="ml-1 text-base font-semibold text-sky-300">{weightUnit}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {daySets} sets · {dayWorkouts.length} exercise{dayWorkouts.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="iron-card rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Runs Till Now
            </span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-1.5 font-display text-4xl font-extrabold leading-none text-cyan-300">
            {formatDistance(totalRunKm, distanceUnit, false)}
            <span className="ml-1 text-base font-semibold text-cyan-400/80">{distanceUnit}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {runs.length} runs logged · {dayRunKm > 0 ? `${formatDistance(dayRunKm, distanceUnit)} today` : 'Rest from running'}
          </div>
        </div>

        <div className="iron-card rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Body Weight
            </span>
            <Scale className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-1.5 font-display text-4xl font-extrabold leading-none text-white">
            {currentBwInfo.weightKg ? formatWeight(currentBwInfo.weightKg, weightUnit, false) : '—'}
            {currentBwInfo.weightKg && (
              <span className="ml-1 text-base font-semibold text-slate-400">{weightUnit}</span>
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {currentBwInfo.isExact ? 'Logged for selected day' : 'Carried from latest weigh-in'}
          </div>
        </div>

        <div className="pr-glow-card rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Personal Records
            </span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-1.5 font-display text-4xl font-extrabold leading-none text-white">
            {allPRs.length}
          </div>
          <div className="mt-1.5 text-[11px] text-amber-200/80">
            Auto-pinned at top of lists
          </div>
        </div>
      </section>

      {/* My Goals & PR Progress Bar with Set Goal + Add Current PR buttons */}
      <GoalsBar
        liftGoals={liftGoals}
        generalGoals={generalGoals}
        allPRs={allPRs}
        runs={runs}
        currentBodyWeightKg={currentBwInfo.weightKg}
        weightUnit={weightUnit}
        distanceUnit={distanceUnit}
        onOpenSetGoal={(ex) => onOpenGoalModal('goal', ex)}
        onOpenAddPR={(ex) => onOpenGoalModal('pr', ex)}
        onOpenBodyRunGoals={() => onOpenGoalModal('body_run')}
        onDeleteGoal={onDeleteGoal}
      />

      {/* Quick Action Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('workouts', 'compound')}
          className="group iron-card flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-sky-400/60 hover:bg-[#112442]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/25 text-sky-300">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold uppercase text-white">Log Compound Lift</div>
              <div className="text-[11px] text-slate-400">Deadlift, Squat, Bench, Clean...</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-sky-400 transition group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workouts', 'accessory')}
          className="group iron-card flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-indigo-400/60 hover:bg-[#132145]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/25 text-indigo-300">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold uppercase text-white">Log Accessory Lift</div>
              <div className="text-[11px] text-slate-400">Type any lift · auto volume &amp; %BW</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-indigo-400 transition group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('runs')}
          className="group iron-card flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-cyan-400/60 hover:bg-[#0e263d]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold uppercase text-white">Log a Run</div>
              <div className="text-[11px] text-slate-400">Easy · Tempo · Interval · Long</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-cyan-400 transition group-hover:translate-x-1" />
        </button>
      </section>

      {/* Runs Done Till Now Compact Overview */}
      <section className="iron-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Runs Done Till Now
            </h3>
            <p className="text-xs text-slate-400">Live tally across all 4 run categories.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('runs')}
            className="text-xs font-semibold text-sky-300 transition hover:text-sky-200"
          >
            Open Runs →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {RUN_TYPES.map((t) => {
            const meta = RUN_TYPE_META[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => onNavigate('runs')}
                className="rounded-xl border border-blue-400/20 bg-[#071324] p-3 text-left transition hover:border-sky-400/45"
              >
                <span className={`inline-block rounded border px-1.5 py-px text-[10px] font-bold uppercase ${meta.badgeClass}`}>
                  {meta.label}
                </span>
                <div className="mt-2 font-display text-2xl font-extrabold leading-none text-white">
                  {runCounts.res[t]}{' '}
                  <span className="text-xs font-semibold text-slate-400">
                    {runCounts.res[t] === 1 ? 'run' : 'runs'}
                  </span>
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-sky-300">
                  {formatDistance(runCounts.dist[t], distanceUnit)}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pinned All-Time PRs */}
      <PRLeaderboard
        title="All-Time Personal Records"
        subtitle="Automatically pinned right at the top across all your compound & accessory lifts."
        prs={allPRs}
        liftGoals={liftGoals}
        weightUnit={weightUnit}
        currentBodyWeightKg={currentBwInfo.weightKg}
        onSelectExercise={() => onNavigate('workouts')}
        onOpenAddPR={() => onOpenGoalModal('pr')}
        onOpenSetGoal={() => onOpenGoalModal('goal')}
        maxItems={8}
      />

      {/* 14-Day Volume Chart */}
      <section className="iron-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              14-Day Lifting Volume ({weightUnit})
            </h3>
            <p className="text-xs text-slate-400">Total weight moved across sets × reps each day.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="text-xs font-semibold text-sky-300 transition hover:text-sky-200"
          >
            Full Log →
          </button>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={volumeChartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="volBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0.55} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.12)" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={{ stroke: 'rgba(59,130,246,0.2)' }}
                tickLine={false}
              />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                contentStyle={{
                  backgroundColor: '#0a182d',
                  border: '1px solid rgba(56,189,248,0.35)',
                  borderRadius: '12px',
                  color: '#f1f5f9',
                  fontSize: '12px',
                }}
                formatter={(value: number) => [`${value.toLocaleString()} ${weightUnit}`, 'Volume']}
              />
              <Bar dataKey="volume" fill="url(#volBar)" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

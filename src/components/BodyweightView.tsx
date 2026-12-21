import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BodyWeightEntry, ManualPR, WeightUnit, WorkoutEntry } from '../types';
import {
  computeExercisePRs,
  displayToKg,
  formatDateFull,
  formatDateShort,
  formatWeight,
  getRatioTier,
  kgToDisplay,
} from '../utils/calculations';

interface BodyweightViewProps {
  selectedDate: string;
  bodyWeights: BodyWeightEntry[];
  workouts: WorkoutEntry[];
  manualPRs: ManualPR[];
  currentBwInfo: { weightKg: number | null; isExact: boolean; sourceDate: string | null };
  weightUnit: WeightUnit;
  onSaveBodyWeight: (date: string, weightKg: number, note?: string) => void;
  onDeleteBodyWeight: (date: string) => void;
}

export function BodyweightView({
  selectedDate,
  bodyWeights,
  workouts,
  manualPRs,
  currentBwInfo,
  weightUnit,
  onSaveBodyWeight,
  onDeleteBodyWeight,
}: BodyweightViewProps) {
  const [inputVal, setInputVal] = useState(
    currentBwInfo.weightKg
      ? String(Math.round(kgToDisplay(currentBwInfo.weightKg, weightUnit) * 10) / 10)
      : ''
  );
  const [note, setNote] = useState('');

  useEffect(() => {
    setInputVal(
      currentBwInfo.weightKg
        ? String(Math.round(kgToDisplay(currentBwInfo.weightKg, weightUnit) * 10) / 10)
        : ''
    );
  }, [currentBwInfo.weightKg, weightUnit, selectedDate]);

  const sortedDesc = useMemo(
    () => [...bodyWeights].sort((a, b) => b.date.localeCompare(a.date)),
    [bodyWeights]
  );

  const chartData = useMemo(
    () =>
      [...bodyWeights]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((bw) => ({
          date: formatDateShort(bw.date),
          weight: Number(kgToDisplay(bw.weightKg, weightUnit).toFixed(1)),
        })),
    [bodyWeights, weightUnit]
  );

  const latest = sortedDesc[0] ?? null;
  const previous = sortedDesc[1] ?? null;
  const deltaKg = latest && previous ? latest.weightKg - previous.weightKg : null;
  const sevenAvgKg = useMemo(() => {
    const slice = sortedDesc.slice(0, 7);
    if (slice.length === 0) return null;
    return slice.reduce((s, x) => s + x.weightKg, 0) / slice.length;
  }, [sortedDesc]);

  const prs = useMemo(
    () => computeExercisePRs(workouts, bodyWeights, undefined, manualPRs),
    [workouts, bodyWeights, manualPRs]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(inputVal);
    if (!Number.isFinite(num) || num <= 0) return;
    onSaveBodyWeight(selectedDate, displayToKg(num, weightUnit), note.trim() || undefined);
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
          Body Weight &amp; Strength Ratios
        </h1>
        <p className="text-xs text-slate-400">
          Log your daily body weight — every lift’s % of Bodyweight ratio updates automatically.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="iron-card-accent rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            Latest Body Weight
          </div>
          <div className="mt-1 font-display text-4xl font-extrabold leading-none text-white">
            {latest ? formatWeight(latest.weightKg, weightUnit, false) : '—'}
            {latest && <span className="ml-1 text-base font-semibold text-sky-300">{weightUnit}</span>}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {latest ? formatDateShort(latest.date) : 'No weigh-ins yet'}
          </div>
        </div>

        <div className="iron-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Change vs Previous
          </div>
          <div className="mt-1 flex items-center gap-2 font-display text-4xl font-extrabold leading-none text-white">
            {deltaKg !== null ? (
              <>
                <span className={deltaKg <= 0 ? 'text-sky-300' : 'text-amber-300'}>
                  {deltaKg > 0 ? '+' : ''}
                  {(kgToDisplay(deltaKg, weightUnit)).toFixed(1)}
                </span>
                <span className="text-base font-semibold text-slate-400">{weightUnit}</span>
                {deltaKg <= 0 ? (
                  <TrendingDown className="h-5 w-5 text-sky-400" />
                ) : (
                  <TrendingUp className="h-5 w-5 text-amber-400" />
                )}
              </>
            ) : (
              '—'
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">Last weigh-in comparison</div>
        </div>

        <div className="iron-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            7-Entry Average
          </div>
          <div className="mt-1 font-display text-4xl font-extrabold leading-none text-cyan-300">
            {sevenAvgKg ? formatWeight(sevenAvgKg, weightUnit, false) : '—'}
            {sevenAvgKg && <span className="ml-1 text-base font-semibold text-cyan-400/80">{weightUnit}</span>}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">Smoothed trend line</div>
        </div>

        <div className="iron-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Weigh-ins Logged
          </div>
          <div className="mt-1 font-display text-4xl font-extrabold leading-none text-white">
            {bodyWeights.length}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">Consistent daily check-ins</div>
        </div>
      </div>

      {/* Form + Trend Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="iron-card rounded-2xl p-4 sm:p-5 lg:col-span-4">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-white">
                Check-In · {formatDateShort(selectedDate)}
              </h2>
              <p className="text-[11px] text-slate-400">{formatDateFull(selectedDate)}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Body Weight ({weightUnit})
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="350"
                  required
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={weightUnit === 'kg' ? '80.0' : '176.0'}
                  className="w-full rounded-xl border border-blue-400/35 bg-[#061121] px-4 py-3 pr-12 font-display text-3xl font-bold text-white outline-none focus:border-sky-400"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold uppercase text-sky-400">
                  {weightUnit}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Morning fasted, post-long run..."
                className="w-full rounded-xl border border-blue-400/20 bg-[#061121] px-3 py-2.5 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Check className="h-4 w-4" /> Save Daily Weight
            </button>
          </div>
        </form>

        <div className="iron-card flex flex-col rounded-2xl p-4 sm:p-5 lg:col-span-8">
          <div className="mb-3">
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Weight Trend ({weightUnit})
            </h3>
            <p className="text-xs text-slate-400">Track your trajectory alongside your strength output.</p>
          </div>
          {chartData.length < 2 ? (
            <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-blue-400/20 text-xs text-slate-400">
              Log at least 2 weigh-ins to plot your trend chart.
            </div>
          ) : (
            <div className="h-64 min-h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bwFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    domain={['dataMin - 1', 'dataMax + 1']}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a182d',
                      border: '1px solid rgba(56,189,248,0.35)',
                      borderRadius: '12px',
                      color: '#f1f5f9',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [`${value} ${weightUnit}`, 'Body Weight']}
                  />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#bwFill)"
                    dot={{ r: 3.5, fill: '#38bdf8', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: '#ffffff', stroke: '#38bdf8', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Relative Strength Matrix (% of Current BW) */}
      <section className="iron-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4.5 w-4.5 text-amber-300" />
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Relative Strength Ratio vs Today’s Weight
            </h3>
          </div>
          {currentBwInfo.weightKg && (
            <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 font-mono-num text-xs font-bold text-sky-200">
              Base BW: {formatWeight(currentBwInfo.weightKg, weightUnit)}
            </span>
          )}
        </div>
        {prs.length === 0 || !currentBwInfo.weightKg ? (
          <p className="rounded-xl border border-dashed border-blue-400/20 py-6 text-center text-xs text-slate-400">
            Log both your body weight and at least one lift to see your live % of Bodyweight strength matrix.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {prs.map((pr) => {
              const pct = (pr.heaviestWeightKg / currentBwInfo.weightKg!) * 100;
              const estPct = (pr.bestEst1RMKg / currentBwInfo.weightKg!) * 100;
              const tier = getRatioTier(pct, pr.category);
              return (
                <div
                  key={pr.exerciseKey}
                  className="rounded-xl border border-blue-400/20 bg-[#071324] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-white">{pr.exerciseName}</span>
                    <span className={`shrink-0 rounded border px-1.5 py-px text-[9px] font-bold uppercase ${tier.colorClass}`}>
                      {tier.label}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="font-mono-num text-sm font-bold text-slate-200">
                      {formatWeight(pr.heaviestWeightKg, weightUnit)} × {pr.heaviestReps}
                    </span>
                    <span className="font-display text-2xl font-extrabold text-sky-300">
                      {pct.toFixed(1)}% <span className="text-xs font-semibold text-slate-400">BW</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${Math.min(100, pct / 2.2)}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400">
                    Est 1RM ratio: <span className="font-mono-num text-cyan-300">{estPct.toFixed(1)}% BW</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Weigh-in History Table */}
      <section className="iron-card rounded-2xl p-4 sm:p-5">
        <h3 className="mb-3 font-display text-xl font-bold uppercase tracking-wide text-white">
          Weigh-In History
        </h3>
        {sortedDesc.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No weigh-ins recorded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {sortedDesc.map((entry, idx) => {
              const prev = sortedDesc[idx + 1];
              const diff = prev ? entry.weightKg - prev.weightKg : null;
              return (
                <div
                  key={entry.date}
                  className="flex items-center justify-between rounded-xl border border-blue-400/15 bg-[#071324] px-3.5 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{formatDateShort(entry.date)}</span>
                      <span className="text-[11px] text-slate-500">{entry.date}</span>
                    </div>
                    {entry.note && <div className="text-[11px] italic text-slate-400">{entry.note}</div>}
                  </div>
                  <div className="flex items-center gap-3">
                    {diff !== null && (
                      <span
                        className={`font-mono-num text-[11px] font-semibold ${
                          diff <= 0 ? 'text-sky-300' : 'text-amber-300'
                        }`}
                      >
                        {diff > 0 ? '+' : ''}
                        {kgToDisplay(diff, weightUnit).toFixed(1)} {weightUnit}
                      </span>
                    )}
                    <span className="font-mono-num text-sm font-bold text-white">
                      {formatWeight(entry.weightKg, weightUnit)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteBodyWeight(entry.date)}
                      title="Delete weigh-in"
                      className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Clock,
  Flame,
  Gauge,
  Route,
  Timer,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DistanceUnit, RunEntry, RunType } from '../types';
import {
  displayToKm,
  formatDateShort,
  formatDistance,
  formatDuration,
  formatPace,
  kmToDisplay,
  RUN_TYPE_META,
  RUN_TYPES,
} from '../utils/calculations';

interface RunsViewProps {
  selectedDate: string;
  runs: RunEntry[];
  distanceUnit: DistanceUnit;
  onAddRun: (entry: Omit<RunEntry, 'id' | 'createdAt'>) => void;
  onDeleteRun: (id: string) => void;
}

export function RunsView({
  selectedDate,
  runs,
  distanceUnit,
  onAddRun,
  onDeleteRun,
}: RunsViewProps) {
  const [runType, setRunType] = useState<RunType>('easy');
  const [distanceInput, setDistanceInput] = useState('5.0');
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('28');
  const [seconds, setSeconds] = useState('00');
  const [splitsNote, setSplitsNote] = useState('');
  const [rpe, setRpe] = useState(5);
  const [notes, setNotes] = useState('');
  const [historyFilter, setHistoryFilter] = useState<RunType | 'all'>('all');

  const durationSec =
    Math.max(0, parseInt(hours || '0', 10)) * 3600 +
    Math.max(0, parseInt(minutes || '0', 10)) * 60 +
    Math.max(0, parseInt(seconds || '0', 10));
  const distNum = Math.max(0, parseFloat(distanceInput || '0'));
  const distKm = displayToKm(distNum, distanceUnit);

  const statsByType = useMemo(() => {
    const map = {} as Record<
      RunType,
      { count: number; totalKm: number; totalSec: number; lastDate: string | null }
    >;
    for (const t of RUN_TYPES) {
      map[t] = { count: 0, totalKm: 0, totalSec: 0, lastDate: null };
    }
    for (const r of runs) {
      const bucket = map[r.type];
      bucket.count += 1;
      bucket.totalKm += r.distanceKm;
      bucket.totalSec += r.durationSec;
      if (!bucket.lastDate || r.date > bucket.lastDate) {
        bucket.lastDate = r.date;
      }
    }
    return map;
  }, [runs]);

  const totalDistanceKm = useMemo(() => runs.reduce((sum, r) => sum + r.distanceKm, 0), [runs]);
  const totalTimeSec = useMemo(() => runs.reduce((sum, r) => sum + r.durationSec, 0), [runs]);

  const chartData = useMemo(
    () =>
      RUN_TYPES.map((t) => ({
        name: RUN_TYPE_META[t].shortLabel,
        distance: Number(kmToDisplay(statsByType[t].totalKm, distanceUnit).toFixed(2)),
        color: RUN_TYPE_META[t].colorHex,
        count: statsByType[t].count,
      })),
    [statsByType, distanceUnit]
  );

  const filteredRuns = useMemo(() => {
    const list = historyFilter === 'all' ? runs : runs.filter((r) => r.type === historyFilter);
    return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [runs, historyFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (distKm <= 0 || durationSec <= 0) return;
    onAddRun({
      date: selectedDate,
      type: runType,
      distanceKm: distKm,
      durationSec,
      splitsNote: splitsNote.trim() || undefined,
      rpe,
      notes: notes.trim() || undefined,
    });
    setSplitsNote('');
    setNotes('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
            Running Command
          </h1>
          <p className="text-xs text-slate-400">
            Track Easy, Tempo, Interval, and Long runs — always see every run you’ve completed till now.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-sky-400/30 bg-[#081529] px-4 py-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Logged
            </div>
            <div className="font-display text-2xl font-extrabold leading-none text-sky-300">
              {formatDistance(totalDistanceKm, distanceUnit)}
            </div>
          </div>
          <div className="h-7 w-px bg-blue-400/20" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Runs
            </div>
            <div className="font-display text-2xl font-extrabold leading-none text-white">
              {runs.length}
            </div>
          </div>
          <div className="hidden h-7 w-px bg-blue-400/20 sm:block" />
          <div className="hidden sm:block">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Avg Pace
            </div>
            <div className="font-mono-num text-sm font-bold text-cyan-300">
              {formatPace(totalDistanceKm, totalTimeSec, distanceUnit)}
            </div>
          </div>
        </div>
      </div>

      {/* Runs Completed Till Now Breakdown Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {RUN_TYPES.map((type) => {
          const meta = RUN_TYPE_META[type];
          const stat = statsByType[type];
          const pct = totalDistanceKm > 0 ? (stat.totalKm / totalDistanceKm) * 100 : 0;
          const completed = stat.count > 0;
          return (
            <button
              key={type}
              type="button"
              onClick={() => {
                setRunType(type);
                setHistoryFilter(type);
              }}
              className={`iron-card flex flex-col justify-between rounded-2xl p-4 text-left transition hover:border-sky-400/50 ${
                runType === type ? 'ring-1 ring-sky-400/50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                  <div className="mt-1 text-[11px] text-slate-400">{meta.zone}</div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                    completed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {stat.count} done
                </span>
              </div>

              <div className="mt-3">
                <div className="font-display text-3xl font-extrabold leading-none text-white">
                  {formatDistance(stat.totalKm, distanceUnit, false)}
                  <span className="ml-1 text-sm font-semibold text-sky-300">{distanceUnit}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono-num">
                    {stat.count > 0 ? formatPace(stat.totalKm, stat.totalSec, distanceUnit) : 'Not done yet'}
                  </span>
                  <span>{stat.lastDate ? `Last: ${formatDateShort(stat.lastDate)}` : '—'}</span>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[10px] text-slate-400">
                  <span>Share of mileage</span>
                  <span className="font-mono-num font-semibold text-slate-200">{pct.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${meta.barClass}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Log Run Form + Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="iron-card rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-blue-500/20 text-sky-300">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Log a Run · {formatDateShort(selectedDate)}
              </h2>
              <p className="text-xs text-slate-400">Choose your run type and pace calculates automatically.</p>
            </div>
          </div>

          {/* 4 Run Type Selector Cards */}
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RUN_TYPES.map((type) => {
              const meta = RUN_TYPE_META[type];
              const active = runType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRunType(type)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active ? meta.activeCardClass : 'border-blue-400/15 bg-[#071324] hover:border-blue-400/45'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{meta.label}</div>
                  <div className="mt-0.5 text-[10px] leading-tight text-slate-400">{meta.subtitle}</div>
                </button>
              );
            })}
          </div>

          {/* Distance + Duration + Live Pace */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Route className="h-3.5 w-3.5" /> Distance ({distanceUnit})
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={distanceInput}
                onChange={(e) => setDistanceInput(e.target.value)}
                required
                className="w-full rounded-lg border border-blue-400/25 bg-[#050d1a] px-3 py-2 font-display text-2xl font-bold text-white outline-none focus:border-sky-400"
              />
              <div className="mt-1.5 flex gap-1">
                {['3', '5', '8', '10', '15'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDistanceInput(d)}
                    className="flex-1 rounded bg-[#0c1d36] py-0.5 font-mono-num text-[10px] font-semibold text-slate-300 hover:bg-blue-500/25 hover:text-white"
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-blue-400/20 bg-[#071324] p-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Clock className="h-3.5 w-3.5" /> Duration (H:M:S)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="H"
                  aria-label="Hours"
                  className="rounded-lg border border-blue-400/25 bg-[#050d1a] px-1 py-2 text-center font-mono-num text-base font-bold text-white outline-none focus:border-sky-400"
                />
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="M"
                  aria-label="Minutes"
                  className="rounded-lg border border-blue-400/25 bg-[#050d1a] px-1 py-2 text-center font-mono-num text-base font-bold text-white outline-none focus:border-sky-400"
                />
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={seconds}
                  onChange={(e) => setSeconds(e.target.value)}
                  placeholder="S"
                  aria-label="Seconds"
                  className="rounded-lg border border-blue-400/25 bg-[#050d1a] px-1 py-2 text-center font-mono-num text-base font-bold text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="mt-1.5 flex justify-around text-[9px] uppercase tracking-wider text-slate-500">
                <span>Hrs</span>
                <span>Min</span>
                <span>Sec</span>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-blue-600/20 to-[#071324] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Gauge className="h-3.5 w-3.5" /> Live Pace
              </div>
              <div className="mt-1 font-display text-3xl font-extrabold leading-none text-white">
                {formatPace(distKm, durationSec, distanceUnit)}
              </div>
              <div className="mt-1.5 font-mono-num text-[10px] text-slate-300">
                {distNum > 0 && durationSec > 0
                  ? `${((kmToDisplay(distKm, distanceUnit) / durationSec) * 3600).toFixed(1)} ${distanceUnit}/h avg`
                  : 'Enter distance & time'}
              </div>
            </div>
          </div>

          {/* Splits / Effort / Notes */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Intervals / Splits (Optional)
              </label>
              <input
                type="text"
                value={splitsNote}
                onChange={(e) => setSplitsNote(e.target.value)}
                placeholder={
                  runType === 'interval'
                    ? 'e.g., 6 × 800m @ 3:45 w/ 2m jog'
                    : runType === 'tempo'
                      ? 'e.g., 5 km @ threshold pace'
                      : 'Optional splits or route note'
                }
                className="w-full rounded-xl border border-blue-400/20 bg-[#061121] px-3 py-2 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Flame className="h-3 w-3 text-sky-400" /> Effort (RPE)
                </label>
                <span className="font-mono-num text-xs font-bold text-sky-300">{rpe} / 10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={rpe}
                onChange={(e) => setRpe(parseInt(e.target.value, 10))}
                className="mt-1.5 w-full accent-sky-400"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did the run feel?"
              className="flex-1 rounded-xl border border-blue-400/20 bg-[#061121] px-3.5 py-2.5 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
            />
            <button
              type="submit"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-blue-600/35 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Check className="h-4 w-4" /> Log {RUN_TYPE_META[runType].label}
            </button>
          </div>
        </form>

        {/* Mileage Chart */}
        <div className="iron-card flex flex-col rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="mb-3">
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Mileage by Run Type
            </h3>
            <p className="text-xs text-slate-400">
              Total {distanceUnit} accumulated across all 4 training zones till now.
            </p>
          </div>
          <div className="h-72 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.12)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: 'rgba(59,130,246,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0a182d',
                    border: '1px solid rgba(56,189,248,0.35)',
                    borderRadius: '12px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [`${value} ${distanceUnit}`, 'Distance']}
                />
                <Bar dataKey="distance" radius={[8, 8, 0, 0]} maxBarSize={54}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Runs Completed Till Now History List */}
      <section className="iron-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Runs Completed Till Now ({filteredRuns.length})
            </h2>
            <p className="text-xs text-slate-400">Complete chronological record of every run you’ve logged.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryFilter('all')}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                historyFilter === 'all'
                  ? 'border-sky-400 bg-blue-600/30 text-white'
                  : 'border-blue-400/20 bg-[#071324] text-slate-400 hover:text-white'
              }`}
            >
              All ({runs.length})
            </button>
            {RUN_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setHistoryFilter(t)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  historyFilter === t
                    ? 'border-sky-400 bg-blue-600/30 text-white'
                    : 'border-blue-400/20 bg-[#071324] text-slate-400 hover:text-white'
                }`}
              >
                {RUN_TYPE_META[t].shortLabel} ({statsByType[t].count})
              </button>
            ))}
          </div>
        </div>

        {filteredRuns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-blue-400/20 bg-[#061121]/50 py-8 text-center text-xs text-slate-400">
            No runs logged in this category yet — log your first run above!
          </div>
        ) : (
          <div className="space-y-2">
            {filteredRuns.map((r) => {
              const meta = RUN_TYPE_META[r.type];
              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-2 rounded-xl border border-blue-400/20 bg-[#071324] p-3.5 transition hover:border-sky-400/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-300">{formatDateShort(r.date)}</span>
                      {r.rpe && (
                        <span className="rounded bg-slate-800 px-1.5 py-px font-mono-num text-[10px] text-slate-300">
                          RPE {r.rpe}/10
                        </span>
                      )}
                    </div>
                    {r.splitsNote && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-sky-200">
                        <Timer className="h-3.5 w-3.5 text-sky-400" />
                        {r.splitsNote}
                      </div>
                    )}
                    {r.notes && <p className="text-[11px] italic text-slate-400">“{r.notes}”</p>}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="grid grid-cols-3 gap-3 text-right">
                      <div>
                        <div className="text-[9px] uppercase text-slate-500">Distance</div>
                        <div className="font-mono-num text-sm font-bold text-white">
                          {formatDistance(r.distanceKm, distanceUnit)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-500">Time</div>
                        <div className="font-mono-num text-sm font-semibold text-slate-200">
                          {formatDuration(r.durationSec)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-slate-500">Pace</div>
                        <div className="font-mono-num text-sm font-bold text-sky-300">
                          {formatPace(r.distanceKm, r.durationSec, distanceUnit)}
                        </div>
                      </div>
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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

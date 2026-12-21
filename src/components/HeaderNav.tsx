import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Dumbbell,
  LayoutDashboard,
  Scale,
} from 'lucide-react';
import { AppTab, DistanceUnit, WeightUnit } from '../types';
import { formatDateShort, localDateISO, shiftDateISO } from '../utils/calculations';

interface HeaderNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  onToggleWeightUnit: () => void;
  onToggleDistanceUnit: () => void;
  onOpenDataModal: () => void;
  todayCount: number;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workouts', label: 'Workouts', icon: Dumbbell },
  { id: 'runs', label: 'Runs', icon: Activity },
  { id: 'bodyweight', label: 'Weight', icon: Scale },
  { id: 'log', label: 'Log', icon: ClipboardList },
];

export function HeaderNav({
  activeTab,
  onSelectTab,
  selectedDate,
  onChangeDate,
  weightUnit,
  distanceUnit,
  onToggleWeightUnit,
  onToggleDistanceUnit,
  onOpenDataModal,
  todayCount,
}: HeaderNavProps) {
  const isToday = selectedDate === localDateISO(0);

  return (
    <header className="sticky top-0 z-30 border-b border-blue-500/20 bg-[#060f1d]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Top Row: Brand + Mobile Controls */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="group flex items-center gap-2.5 text-left"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/40 bg-gradient-to-br from-blue-600 to-cyan-500 shadow-[0_0_20px_-4px_rgba(37,99,235,0.75)] transition group-hover:scale-105">
              <Dumbbell className="h-5 w-5 text-white -rotate-45" strokeWidth={2.4} />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold leading-none tracking-wider text-white">
                ARETE
              </div>
              <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-sky-300/80">
                Iron · Runs · Grit
              </div>
            </div>
          </button>

          {/* Compact utilities (visible on mobile top right) */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={onToggleWeightUnit}
              className="rounded-lg border border-blue-400/25 bg-blue-950/60 px-2.5 py-1.5 font-mono-num text-[11px] font-semibold uppercase text-sky-200 transition hover:border-sky-400/60"
            >
              {weightUnit}
            </button>
            <button
              type="button"
              onClick={onToggleDistanceUnit}
              className="rounded-lg border border-blue-400/25 bg-blue-950/60 px-2.5 py-1.5 font-mono-num text-[11px] font-semibold uppercase text-sky-200 transition hover:border-sky-400/60"
            >
              {distanceUnit}
            </button>
            <button
              type="button"
              onClick={onOpenDataModal}
              title="Backup & Data"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-950/60 text-slate-300 transition hover:border-sky-400/60 hover:text-white"
            >
              <Database className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border border-sky-400/45 bg-gradient-to-b from-blue-600/35 to-blue-700/20 text-white shadow-[0_0_20px_-6px_rgba(56,189,248,0.65)]'
                    : 'border border-transparent text-slate-400 hover:bg-blue-900/25 hover:text-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.id === 'log' && todayCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-sky-500/25 px-1.5 py-px font-mono-num text-[10px] font-bold text-sky-300">
                    {todayCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Row: Date Picker + Desktop Units + Data */}
        <div className="flex items-center justify-between gap-2 lg:justify-end">
          <div className="flex items-center rounded-xl border border-blue-400/25 bg-[#0b182d] p-0.5">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateISO(selectedDate, -1))}
              title="Previous day"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition hover:bg-blue-500/20 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="relative flex cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold text-slate-100">
              <CalendarDays className="h-3.5 w-3.5 text-sky-400" />
              <span>{formatDateShort(selectedDate)}</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Select log date"
              />
            </label>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateISO(selectedDate, 1))}
              title="Next day"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition hover:bg-blue-500/20 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => onChangeDate(localDateISO(0))}
                className="ml-0.5 rounded-lg bg-sky-500/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300 transition hover:bg-sky-500/30"
              >
                Today
              </button>
            )}
          </div>

          <div className="hidden items-center gap-1.5 lg:flex">
            <div className="flex rounded-xl border border-blue-400/25 bg-[#0b182d] p-0.5">
              <button
                type="button"
                onClick={onToggleWeightUnit}
                title="Switch weight unit (kg / lb)"
                className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-semibold uppercase text-sky-300 transition hover:bg-blue-500/20"
              >
                {weightUnit}
              </button>
              <div className="my-1 w-px bg-blue-400/20" />
              <button
                type="button"
                onClick={onToggleDistanceUnit}
                title="Switch distance unit (km / mi)"
                className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-semibold uppercase text-sky-300 transition hover:bg-blue-500/20"
              >
                {distanceUnit}
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenDataModal}
              title="Data backup & reset"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-400/25 bg-[#0b182d] text-slate-300 transition hover:border-sky-400/60 hover:bg-blue-500/15 hover:text-white"
            >
              <Database className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

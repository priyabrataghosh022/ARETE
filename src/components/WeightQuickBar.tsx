import { useEffect, useState } from 'react';
import { Check, Scale } from 'lucide-react';
import { WeightUnit } from '../types';
import {
  displayToKg,
  formatDateShort,
  formatWeight,
  kgToDisplay,
} from '../utils/calculations';

interface WeightQuickBarProps {
  selectedDate: string;
  bodyWeightKg: number | null;
  isExact: boolean;
  sourceDate: string | null;
  weightUnit: WeightUnit;
  onSaveBodyWeight: (date: string, weightKg: number) => void;
}

export function WeightQuickBar({
  selectedDate,
  bodyWeightKg,
  isExact,
  sourceDate,
  weightUnit,
  onSaveBodyWeight,
}: WeightQuickBarProps) {
  const [inputVal, setInputVal] = useState(
    bodyWeightKg ? String(Math.round(kgToDisplay(bodyWeightKg, weightUnit) * 10) / 10) : ''
  );

  useEffect(() => {
    setInputVal(
      bodyWeightKg ? String(Math.round(kgToDisplay(bodyWeightKg, weightUnit) * 10) / 10) : ''
    );
  }, [bodyWeightKg, weightUnit, selectedDate]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(inputVal);
    if (!Number.isFinite(num) || num <= 0) return;
    onSaveBodyWeight(selectedDate, displayToKg(num, weightUnit));
  };

  return (
    <form
      onSubmit={handleSave}
      className="iron-card-accent flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
          <Scale className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
              {formatDateShort(selectedDate)} Body Weight
            </span>
            {bodyWeightKg && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  isExact
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                }`}
              >
                {isExact ? 'Logged Today' : `Using ${sourceDate ? formatDateShort(sourceDate) : 'Latest'}`}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Powers every live <span className="text-sky-300 font-medium">% of Bodyweight</span> ratio across your lifts.
            {bodyWeightKg && (
              <span className="ml-1.5 font-mono-num text-slate-200 font-semibold">
                Current: {formatWeight(bodyWeightKg, weightUnit)}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <input
            type="number"
            step="0.1"
            min="20"
            max="350"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={weightUnit === 'kg' ? '80.0' : '176.0'}
            className="w-28 rounded-xl border border-blue-400/30 bg-[#061121] px-3 py-2 pr-9 font-mono-num text-sm font-bold text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase text-sky-400">
            {weightUnit}
          </span>
        </div>
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 active:scale-[0.98]"
        >
          <Check className="h-3.5 w-3.5" />
          Set BW
        </button>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Quote as QuoteIcon, Shuffle } from 'lucide-react';
import { HISTORIC_QUOTES } from '../data/quotes';
import { getDailyQuoteIndex } from '../utils/calculations';

interface QuoteBannerProps {
  selectedDate: string;
}

export function QuoteBanner({ selectedDate }: QuoteBannerProps) {
  const dailyIndex = getDailyQuoteIndex(HISTORIC_QUOTES.length, selectedDate);
  const [offset, setOffset] = useState(0);
  const index = (dailyIndex + offset + HISTORIC_QUOTES.length * 100) % HISTORIC_QUOTES.length;
  const quote = HISTORIC_QUOTES[index];

  const handleRandom = () => {
    const next = Math.floor(Math.random() * HISTORIC_QUOTES.length);
    setOffset(next - dailyIndex);
  };

  return (
    <div className="relative overflow-hidden border-b border-blue-500/25 bg-gradient-to-r from-[#071122] via-[#0c1e3d] to-[#071122]">
      {/* Subtle electric blue top hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-sky-400/80 to-transparent" />

      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-blue-500/15 text-sky-300">
            <QuoteIcon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-medium leading-snug text-slate-100 sm:text-sm">
              “{quote.text}”
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-sky-200/80">
              <span className="font-semibold tracking-wide text-sky-300 uppercase">
                — {quote.author}
              </span>
              <span className="text-blue-400/50">•</span>
              <span className="text-slate-400">{quote.title}</span>
              <span className="hidden rounded border border-blue-400/25 bg-blue-500/10 px-1.5 py-px text-[10px] font-medium uppercase tracking-wider text-blue-200 sm:inline-block">
                {quote.era}
              </span>
              <span className="hidden text-slate-500 md:inline">({quote.source})</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setOffset((o) => o - 1)}
            title="Previous quote"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-blue-400/20 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/50 hover:bg-blue-500/15 hover:text-sky-200"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRandom}
            title="Random historic quote"
            className="flex h-7 items-center gap-1 rounded-md border border-blue-400/20 bg-slate-900/60 px-2 text-[11px] font-medium text-slate-300 transition hover:border-sky-400/50 hover:bg-blue-500/15 hover:text-sky-200"
          >
            <Shuffle className="h-3 w-3" />
            <span className="hidden sm:inline">Inspire</span>
          </button>
          <button
            type="button"
            onClick={() => setOffset((o) => o + 1)}
            title="Next quote"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-blue-400/20 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/50 hover:bg-blue-500/15 hover:text-sky-200"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

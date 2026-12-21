import { CheckCircle2, Info, Trophy, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]">
      {toasts.map((t) => {
        const isPR = t.variant === 'pr';
        const isSuccess = t.variant === 'success';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-pop flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-md ${
              isPR
                ? 'border-amber-400/60 bg-gradient-to-r from-[#1a2b4d] via-[#17284a] to-[#3a2810] text-amber-100 shadow-amber-500/20'
                : isSuccess
                  ? 'border-sky-400/40 bg-[#0d1f3a]/95 text-slate-100 shadow-blue-950/60'
                  : 'border-blue-400/30 bg-[#0c1a30]/95 text-slate-100'
            }`}
          >
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isPR
                  ? 'bg-amber-500/20 text-amber-300'
                  : isSuccess
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-blue-500/20 text-blue-300'
              }`}
            >
              {isPR ? (
                <Trophy className="h-4 w-4" />
              ) : isSuccess ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Info className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${isPR ? 'text-amber-300 tracking-wide' : 'text-white'}`}>
                {t.title}
              </p>
              {t.description && <p className="mt-0.5 text-xs text-slate-300">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

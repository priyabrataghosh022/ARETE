import { useRef, useState } from 'react';
import { Download, RotateCcw, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { AppState } from '../types';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onImport: (json: string) => boolean;
  onLoadSample: () => void;
  onClearAll: () => void;
}

export function DataModal({
  open,
  onClose,
  state,
  onImport,
  onLoadSample,
  onClearAll,
}: DataModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arete-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && onImport(reader.result)) {
        onClose();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="iron-card-accent w-full max-w-md rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Data &amp; Backups
            </h2>
            <p className="text-xs text-slate-400">
              All logs save automatically in your browser’s local storage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-blue-400/20 bg-[#061121] p-3 text-center">
          <div>
            <div className="font-display text-2xl font-bold text-white">{state.workouts.length}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Lift Logs</div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-sky-300">{state.runs.length}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Runs</div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-cyan-300">{state.bodyWeights.length}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Weigh-ins</div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center gap-3 rounded-xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-left text-sm font-semibold text-white transition hover:border-sky-400/60 hover:bg-blue-500/25"
          >
            <Download className="h-4 w-4 text-sky-300" />
            <div>
              <div>Export JSON Backup</div>
              <div className="text-[11px] font-normal text-slate-400">Download all lifts, runs &amp; weight history</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-xl border border-blue-400/25 bg-[#091629] px-4 py-3 text-left text-sm font-semibold text-slate-100 transition hover:border-sky-400/50 hover:bg-[#0e203b]"
          >
            <Upload className="h-4 w-4 text-cyan-300" />
            <div>
              <div>Import Backup</div>
              <div className="text-[11px] font-normal text-slate-400">Restore from a previously saved JSON file</div>
            </div>
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleFile} className="hidden" />

          <button
            type="button"
            onClick={() => {
              onLoadSample();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-blue-400/25 bg-[#091629] px-4 py-3 text-left text-sm font-semibold text-slate-100 transition hover:border-sky-400/50 hover:bg-[#0e203b]"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <div>
              <div>Load Sample Athlete Data</div>
              <div className="text-[11px] font-normal text-slate-400">Populate 2 weeks of demo lifts, PRs &amp; 4 run types</div>
            </div>
          </button>

          <div className="border-t border-blue-400/15 pt-2.5">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-left text-sm font-semibold text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear All Data &amp; Start Fresh</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/50 p-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold uppercase text-white hover:bg-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Confirm Wipe
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex items-center gap-1 rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

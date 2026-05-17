import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, X, Loader2, AlertOctagon } from 'lucide-react';
import { useInstallProgress } from '@/lib/queries';
import { tauri } from '@/lib/tauri';

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function InstallProgressModal() {
  const { progress, reset } = useInstallProgress();
  const visible = progress !== null;
  const totalDone = progress ? progress.installed + progress.skipped + progress.failed : 0;
  const totalPct = progress && progress.total > 0 ? Math.round((totalDone / progress.total) * 100) : 0;

  return (
    <AnimatePresence>
      {visible && progress && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl"
          >
            <header className="p-4 border-b border-slate-800 flex items-center gap-2">
              <h2 className="font-semibold flex-1">
                {progress.done
                  ? progress.cancelled ? 'Annule' : 'Installation terminee'
                  : 'Installation en cours...'}
              </h2>
              {progress.done && (
                <button onClick={reset} className="size-8 grid place-items-center rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800" aria-label="Fermer">
                  <X className="size-4" />
                </button>
              )}
            </header>

            <div className="p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs text-slate-400">
                  <span>{totalDone} / {progress.total}</span>
                  <span>{totalPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full bg-brand-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${totalPct}%` }}
                    transition={{ type: 'spring', damping: 26, stiffness: 200 }}
                  />
                </div>
              </div>

              {progress.current && (
                <div className="rounded-lg bg-slate-950/60 p-2.5">
                  <p className="text-xs text-slate-100 truncate inline-flex items-center gap-1.5">
                    <Loader2 className="size-3.5 animate-spin text-brand-400" />
                    {progress.current.filename || progress.current.modidstr}
                  </p>
                  {progress.current.totalBytes && (
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{fmtBytes(progress.current.received)} / {fmtBytes(progress.current.totalBytes)}</span>
                      <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-brand-400"
                          style={{ width: `${Math.round((progress.current.received / progress.current.totalBytes) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <Stat label="Installes" value={progress.installed} color="emerald" icon={CheckCircle2} />
                <Stat label="Ignores" value={progress.skipped} color="slate" />
                <Stat label="Echecs" value={progress.failed} color="rose" icon={AlertOctagon} />
                <Stat label="Pruges" value={progress.pruned} color="amber" />
              </div>

              {progress.errors.length > 0 && (
                <details className="border border-rose-500/30 rounded-lg bg-rose-500/5">
                  <summary className="px-3 py-2 cursor-pointer text-xs text-rose-300 inline-flex items-center gap-1.5 select-none">
                    <AlertTriangle className="size-3.5" />
                    {progress.errors.length} erreur{progress.errors.length > 1 ? 's' : ''}
                  </summary>
                  <ul className="px-3 pb-2 text-[11px] space-y-1">
                    {progress.errors.slice(0, 6).map((e, i) => (
                      <li key={i} className="text-slate-300">
                        <code className="text-slate-100">{e.modidstr}</code> : {e.error}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {!progress.done && (
                <button
                  onClick={() => tauri.cancelInstall()}
                  className="w-full py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-700 text-xs"
                >
                  Annuler
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Stat({ label, value, color, icon: Icon }: { label: string; value: number; color: 'emerald' | 'slate' | 'rose' | 'amber'; icon?: typeof CheckCircle2 }) {
  const colorMap = {
    emerald: 'text-emerald-300',
    slate: 'text-slate-400',
    rose: 'text-rose-300',
    amber: 'text-amber-300',
  };
  return (
    <div className="rounded-md bg-slate-950/60 py-2 flex flex-col items-center">
      <span className={`font-semibold text-base inline-flex items-center gap-1 ${colorMap[color]}`}>
        {Icon && <Icon className="size-3.5" />}
        {value}
      </span>
      <span className="text-[10px] text-slate-500 uppercase tracking-wide">{label}</span>
    </div>
  );
}

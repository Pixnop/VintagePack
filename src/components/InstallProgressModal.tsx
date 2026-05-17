import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, X, Loader2, AlertOctagon, HardDrive, FolderOpen } from 'lucide-react';
import { useInstallProgress } from '@/lib/queries';
import { tauri } from '@/lib/tauri';
import { useSettings } from '@/store/settingsStore';
import { useDetectedModsFolder } from '@/lib/queries';

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} ko`;
  return `${(n / 1024 / 1024).toFixed(1)} Mo`;
}

export function InstallProgressModal() {
  const { progress, reset } = useInstallProgress();
  const detected = useDetectedModsFolder();
  const custom = useSettings(s => s.customFolder);
  const folder = custom ?? detected.data?.path ?? null;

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
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 grid place-items-center p-8 bg-canvas-950/72 backdrop-blur-[8px]"
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[560px] flex flex-col overflow-hidden rounded-2xl border border-canvas-700 bg-canvas-900 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]"
          >
            <header className="relative px-6 pt-5 pb-4 border-b border-canvas-700/60 flex items-start gap-[18px]">
              <div className="size-14 shrink-0 rounded-xl grid place-items-center bg-gradient-to-br from-brand-500 to-brand-700 shadow-cta">
                {progress.done && !progress.cancelled
                  ? <CheckCircle2 className="size-6 text-canvas-950" strokeWidth={2.5} />
                  : <Loader2 className="size-6 text-canvas-950 animate-spin" strokeWidth={2.5} />}
              </div>
              <div className="flex-1 min-w-0 pt-1">
                <h2 className="font-display text-[22px] font-semibold leading-tight -tracking-[0.02em] text-canvas-50">
                  {progress.cancelled ? 'Annulée' : progress.done ? 'Installation terminée' : 'Installation en cours'}
                </h2>
                <p className="text-[13px] text-canvas-300 mt-1 tabular">
                  {progress.done
                    ? `${progress.installed} installés · ${progress.skipped} ignorés · ${progress.failed} échecs`
                    : `${totalDone} / ${progress.total}`}
                </p>
              </div>
              {progress.done && (
                <button
                  onClick={reset}
                  className="absolute top-3.5 right-3.5 size-8 grid place-items-center rounded-md text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70 transition-colors"
                  aria-label="Fermer"
                >
                  <X className="size-4" />
                </button>
              )}
            </header>

            <div className="px-6 py-5 space-y-4">
              {/* Progress bar */}
              <div>
                <div className="h-1.5 rounded-full bg-canvas-800 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-brand-500 to-brand-300"
                    style={{ boxShadow: '0 0 12px rgba(132, 204, 22, 0.5)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${totalPct}%` }}
                    transition={{ type: 'spring', damping: 26, stiffness: 200 }}
                  />
                </div>
              </div>

              {/* Current item */}
              {progress.current && !progress.done && (
                <div className="rounded-[10px] bg-canvas-950/60 border border-canvas-700/60 p-3">
                  <p className="text-[12px] text-canvas-50 truncate inline-flex items-center gap-1.5">
                    <Loader2 className="size-3.5 animate-spin text-brand-400" />
                    <span className="font-mono">{progress.current.filename || progress.current.modidstr}</span>
                  </p>
                  {progress.current.totalBytes !== null && progress.current.totalBytes > 0 && (
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-canvas-300">
                      <span className="font-mono tabular shrink-0">
                        {fmtBytes(progress.current.received)} / {fmtBytes(progress.current.totalBytes)}
                      </span>
                      <div className="flex-1 h-1 rounded-full bg-canvas-800 overflow-hidden">
                        <div
                          className="h-full bg-brand-400"
                          style={{ width: `${Math.round((progress.current.received / progress.current.totalBytes) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Stats grid */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <Tile label="Installés" value={progress.installed} icon={CheckCircle2} accent="brand" />
                <Tile label="Ignorés" value={progress.skipped} />
                <Tile label="Échecs" value={progress.failed} icon={AlertOctagon} accent={progress.failed ? 'rose' : 'mute'} />
                <Tile label="Purgés" value={progress.pruned} accent="ember" />
              </div>

              {/* Errors */}
              {progress.errors.length > 0 && (
                <details className="rounded-[10px] border border-rose-500/30 bg-rose-500/5 overflow-hidden">
                  <summary className="px-3 py-2 cursor-pointer text-[12px] text-rose-300 inline-flex items-center gap-1.5 select-none list-none [&::-webkit-details-marker]:hidden">
                    <AlertTriangle className="size-3.5" />
                    {progress.errors.length} erreur{progress.errors.length > 1 ? 's' : ''}
                  </summary>
                  <ul className="px-3 pb-2.5 text-[11px] space-y-1 leading-relaxed border-t border-rose-500/20 pt-2">
                    {progress.errors.slice(0, 8).map((e, i) => (
                      <li key={i} className="text-canvas-100">
                        <code className="font-mono text-canvas-50">{e.modidstr}</code>
                        <span className="text-rose-300/85"> · {e.error}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {/* Folder path */}
              {folder && (
                <p className="text-[10px] font-mono text-canvas-300 truncate" title={folder}>
                  → {folder}
                </p>
              )}
            </div>

            {/* Footer */}
            <footer className="px-6 py-4 border-t border-canvas-700/60 bg-canvas-950 flex flex-wrap gap-2 justify-end">
              {!progress.done ? (
                <button
                  onClick={() => tauri.cancelInstall()}
                  className="px-3.5 py-2 rounded-lg border border-canvas-700 text-canvas-200 hover:text-rose-300 hover:border-rose-700/60 hover:bg-rose-500/5 text-[12px] transition-colors"
                >
                  Annuler
                </button>
              ) : (
                <>
                  {folder && (
                    <button
                      onClick={() => tauri.openFolder(folder).catch(() => {})}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-canvas-700 text-canvas-200 hover:text-canvas-50 hover:border-canvas-600 hover:bg-canvas-800/40 text-[12px] font-medium transition-colors"
                    >
                      <FolderOpen className="size-4" /> Ouvrir le dossier
                    </button>
                  )}
                  <button
                    onClick={reset}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-500 text-canvas-950 hover:bg-brand-400 text-[13px] font-semibold shadow-cta transition-colors"
                  >
                    <HardDrive className="size-4" /> Terminé
                  </button>
                </>
              )}
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Tile({ label, value, icon: Icon, accent }: { label: string; value: number; icon?: typeof CheckCircle2; accent?: 'brand' | 'rose' | 'ember' | 'mute' }) {
  const accentColor = accent === 'brand'
    ? 'text-brand-300'
    : accent === 'rose'
      ? 'text-rose-300'
      : accent === 'ember'
        ? 'text-ember-300'
        : 'text-canvas-200';

  return (
    <div className="rounded-md py-2 px-1 bg-canvas-950/60 border border-canvas-700/40 flex flex-col items-center">
      <span className={`text-[18px] font-semibold inline-flex items-center gap-1 tabular font-mono ${accentColor}`}>
        {Icon && <Icon className="size-3.5" />}
        {value}
      </span>
      <span className="text-[9px] text-canvas-300 uppercase tracking-[0.12em] font-semibold">{label}</span>
    </div>
  );
}

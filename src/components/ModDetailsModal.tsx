import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import DOMPurify from 'dompurify';
import {
  X, ExternalLink, Download, Heart, TrendingUp, Calendar, User, Tag,
  GitBranch, AlertTriangle, Plus, Check, Loader2,
} from 'lucide-react';
import { useUi } from '@/store/uiStore';
import { useModpack } from '@/store/modpackStore';
import { useData } from './DataContext';
import { useModDetails, useModinfo } from '@/lib/queries';
import { downloadUrlForFileId, formatCount, formatRelative, getLogoUrl, modPageUrl } from '@/lib/format';
import type { Mod, ModRelease } from '@/types/mod';
import type { ModDetails } from '@/lib/tauri';
import { cn } from '@/lib/cn';
import { usePackActions } from '@/lib/packActions';

export function ModDetailsModal() {
  const { mods } = useData();
  const selected = useUi(s => s.selectedModidstr);
  const select = useUi(s => s.selectMod);
  const baseMod = useMemo(
    () => selected ? mods.find(m => m.modidstr.toLowerCase() === selected.toLowerCase()) ?? null : null,
    [mods, selected],
  );
  const details = useModDetails(selected);

  useEffect(() => {
    if (!baseMod) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') select(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [baseMod, select]);

  return (
    <AnimatePresence>
      {baseMod && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => select(null)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Body baseMod={baseMod} details={details.data ?? null} loadingDetails={details.isLoading} mods={mods} onClose={() => select(null)} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface BodyProps {
  baseMod: Mod;
  details: ModDetails | null;
  loadingDetails: boolean;
  mods: Mod[];
  onClose: () => void;
}

function Body({ baseMod, details, loadingDetails, mods, onClose }: BodyProps) {
  const inPack = useModpack(s => s.has(baseMod.modidstr));
  const setEntryRelease = useModpack(s => s.setEntryRelease);
  const select = useUi(s => s.selectMod);
  const { toggle, isPending } = usePackActions(mods);

  const effective: Mod = details ?? baseMod;
  const logo = getLogoUrl(effective.logo);

  const latest = details?.latest ?? null;
  const modinfo = useModinfo(latest?.fileid ?? null, latest?.releaseid ?? null);

  const html = useMemo(() => {
    const text = details?.text;
    if (!text) return null;
    return DOMPurify.sanitize(text, { ADD_ATTR: ['target', 'rel'] });
  }, [details]);

  const pending = isPending(baseMod.modidstr);

  return (
    <>
      <header className="flex items-start gap-4 p-5 border-b border-slate-800">
        {logo && (
          <img
            src={logo}
            alt=""
            className="size-16 rounded-lg object-cover bg-slate-950"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-slate-100 leading-tight">{effective.name}</h2>
          <p className="text-sm text-slate-400 mt-1 inline-flex items-center gap-1">
            <User className="size-3.5" /> {effective.author}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {effective.tags.map(tag => (
              <span key={tag} className="text-[11px] px-1.5 py-0.5 rounded-md bg-slate-800/80 text-slate-400 inline-flex items-center gap-1">
                <Tag className="size-3" /> {tag}
              </span>
            ))}
          </div>
        </div>
        <button onClick={onClose} className="size-8 grid place-items-center rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800" aria-label="Fermer">
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-slate-800">
          <Stat icon={Download} label="Telechargements" value={formatCount(effective.downloads)} />
          <Stat icon={Heart} label="Abonnes" value={formatCount(effective.follows)} />
          <Stat icon={TrendingUp} label="Tendance" value={formatCount(effective.trendingpoints)} />
          <Stat icon={Calendar} label="Dernier release" value={formatRelative(effective.lastreleased)} />
        </div>

        <section className="p-5 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100 mb-2 inline-flex items-center gap-1.5">
            <GitBranch className="size-4" /> Dependances
          </h3>
          {!latest ? (
            <p className="text-xs text-slate-500">{loadingDetails ? 'Chargement...' : 'Aucun release disponible'}</p>
          ) : modinfo.isLoading ? (
            <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
              <Loader2 className="size-3.5 animate-spin" /> Extraction de modinfo.json...
            </p>
          ) : modinfo.isError ? (
            <p className="text-xs text-rose-400 inline-flex items-center gap-1.5">
              <AlertTriangle className="size-3.5" /> Extraction echouee
            </p>
          ) : modinfo.data && Object.keys(modinfo.data.deps).length === 0 ? (
            <p className="text-xs text-slate-500">Aucune dependance declaree.</p>
          ) : modinfo.data ? (
            <ul className="space-y-1.5">
              {Object.entries(modinfo.data.deps).map(([depId, version]) => {
                const target = mods.find(m => m.modidstr.toLowerCase() === depId.toLowerCase());
                return (
                  <li key={depId} className="flex items-center gap-2 text-xs">
                    {target ? (
                      <button onClick={() => select(target.modidstr)} className="text-brand-300 hover:text-brand-200 font-medium">
                        {target.name}
                      </button>
                    ) : (
                      <span className="text-amber-300 inline-flex items-center gap-1"><AlertTriangle className="size-3" /> {depId}</span>
                    )}
                    <span className="text-slate-500 ml-auto">{version}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>

        <section className="p-5 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100 mb-2">Description</h3>
          {loadingDetails && <p className="text-xs text-slate-500">Chargement...</p>}
          {html ? (
            <div className="prose-mod text-sm text-slate-300" dangerouslySetInnerHTML={{ __html: html }} />
          ) : !loadingDetails && (
            <p className="text-sm text-slate-300">{effective.summary}</p>
          )}
        </section>

        {details && details.releases.length > 0 && (
          <section className="p-5">
            <h3 className="text-sm font-semibold text-slate-100 mb-2">
              Releases ({details.releases.length})
            </h3>
            <ul className="space-y-1.5">
              {details.releases.slice(0, 12).map(r => (
                <ReleaseRow
                  key={r.releaseid}
                  release={r}
                  selected={inPack && useModpack.getState().entries.find(e => e.modidstr.toLowerCase() === baseMod.modidstr.toLowerCase())?.fileid === r.fileid}
                  onUse={() => setEntryRelease(baseMod.modidstr, { fileid: r.fileid, filename: r.filename, modversion: r.modversion })}
                  showUseButton={inPack}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      <footer className="p-4 border-t border-slate-800 flex flex-wrap gap-2">
        <button
          onClick={() => toggle(baseMod)}
          disabled={pending || (!latest && !inPack)}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium',
            inPack ? 'bg-brand-500/15 text-brand-200 border border-brand-500/40' : 'bg-brand-500 text-slate-950 hover:bg-brand-400',
          )}
        >
          {pending ? <><Loader2 className="size-4 animate-spin" /> ...</>
            : inPack ? <><Check className="size-4" /> Dans le pack</>
            : <><Plus className="size-4" /> Ajouter au pack</>}
        </button>
        {latest && (
          <a
            href={downloadUrlForFileId(latest.fileid)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-medium text-sm"
          >
            <Download className="size-4" /> Telecharger
          </a>
        )}
        <a
          href={modPageUrl(baseMod.modidstr)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-medium text-sm"
        >
          <ExternalLink className="size-4" /> Page mod
        </a>
      </footer>
    </>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Download; label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] uppercase tracking-wide text-slate-500 inline-flex items-center gap-1">
        <Icon className="size-3" /> {label}
      </span>
      <span className="text-lg font-semibold text-slate-100">{value}</span>
    </div>
  );
}

function ReleaseRow({ release, selected, onUse, showUseButton }: { release: ModRelease; selected?: boolean; onUse: () => void; showUseButton: boolean }) {
  return (
    <li className={cn(
      'flex items-center gap-2 px-3 py-2 rounded-lg text-xs',
      selected ? 'bg-brand-500/10 border border-brand-500/30' : 'bg-slate-800/40',
    )}>
      <span className="font-medium text-slate-100">{release.modversion}</span>
      <span className="text-slate-500 truncate flex-1">{release.filename}</span>
      <div className="hidden sm:flex flex-wrap gap-1">
        {release.gameTags.map(t => (
          <span key={t} className="text-[10px] px-1 py-0.5 rounded bg-slate-950/60 text-brand-300">{t}</span>
        ))}
      </div>
      <span className="text-slate-500 shrink-0">{formatRelative(release.created)}</span>
      {showUseButton && !selected && (
        <button onClick={onUse} className="text-brand-300 hover:text-brand-200 font-medium ml-2">utiliser</button>
      )}
      <a
        href={downloadUrlForFileId(release.fileid)}
        target="_blank"
        rel="noreferrer"
        className="size-6 grid place-items-center text-slate-400 hover:text-brand-300"
        aria-label="Telecharger"
      >
        <Download className="size-3.5" />
      </a>
    </li>
  );
}

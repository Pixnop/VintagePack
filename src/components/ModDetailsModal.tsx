import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import DOMPurify from 'dompurify';
import {
  X, ExternalLink, Download, Heart, TrendingUp, User, Tag,
  GitBranch, AlertTriangle, Plus, Check, Loader2, Server, Monitor, Globe,
} from 'lucide-react';
import { useUi } from '@/store/uiStore';
import { useModpack } from '@/store/modpackStore';
import { useData } from './DataContext';
import { useModDetails, useModinfo } from '@/lib/queries';
import { downloadUrlForFileId, formatCount, formatRelative, getLogoUrl, modPageUrl, highestGameVersion } from '@/lib/format';
import type { Mod, ModRelease, ModSide } from '@/types/mod';
import type { ModDetails } from '@/lib/tauri';
import { cn } from '@/lib/cn';
import { usePackActions } from '@/lib/packActions';

const SIDE_ICONS: Record<ModSide, typeof Globe> = {
  both: Globe,
  client: Monitor,
  server: Server,
};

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
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 grid place-items-center p-8 bg-canvas-950/72 backdrop-blur-[8px]"
          onClick={() => select(null)}
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[820px] max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-canvas-700 bg-canvas-900 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]"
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
  const SideIcon = SIDE_ICONS[effective.side];
  const gv = effective.latest ? highestGameVersion(effective.latest.gameTags) : null;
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
      {/* ===== Hero ===== */}
      <header className="relative p-6 border-b border-canvas-700/60 flex gap-[18px]">
        <div className="size-[100px] shrink-0 rounded-xl bg-canvas-950 border border-canvas-700 grid place-items-center overflow-hidden">
          {logo ? (
            <img src={logo} alt="" className="max-w-full max-h-full object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
          ) : (
            <span className="text-[36px] opacity-80">📦</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-[28px] font-semibold leading-tight -tracking-[0.02em] text-canvas-50">
            {effective.name}
          </h2>
          <p className="text-[13px] text-canvas-300 mt-1.5 inline-flex items-center gap-1.5">
            <User className="size-3.5" />
            par {effective.author}
            <span className="opacity-60">·</span>
            <span>maj {formatRelative(effective.lastreleased)}</span>
          </p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            <Pill><SideIcon className="size-3" /> {effective.side}</Pill>
            {gv && <Pill><span className="font-mono">{gv}</span></Pill>}
            {effective.tags.slice(0, 6).map(tag => (
              <Pill key={tag}><Tag className="size-3" /> {tag}</Pill>
            ))}
          </div>
        </div>
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 size-8 grid place-items-center rounded-md text-canvas-200 hover:text-canvas-50 hover:bg-canvas-800/70 transition-colors"
          aria-label="Fermer"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto min-h-0">
        {/* ===== Stats ===== */}
        <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-canvas-700/60">
          <Stat label="Téléchargements" icon={Download} value={formatCount(effective.downloads)} />
          <Stat label="Abonnés" icon={Heart} value={formatCount(effective.follows)} />
          <Stat label="Tendance" icon={TrendingUp} value={formatCount(effective.trendingpoints)} />
          <Stat label="Version" value={latest?.modversion ?? '—'} mono />
        </div>

        {/* ===== Dependencies ===== */}
        <section className="p-6 border-b border-canvas-700/60">
          <h3 className="font-display text-[15px] font-semibold text-canvas-50 mb-2.5 inline-flex items-center gap-1.5">
            <GitBranch className="size-4 text-brand-400" /> Dépendances
          </h3>
          <DependenciesBlock latest={latest} modinfo={modinfo} loadingDetails={loadingDetails} mods={mods} onSelect={select} />
        </section>

        {/* ===== Description ===== */}
        <section className="p-6 border-b border-canvas-700/60">
          <h3 className="font-display text-[15px] font-semibold text-canvas-50 mb-2">Description</h3>
          {loadingDetails && (
            <div className="space-y-2">
              <div className="skeleton h-4 rounded w-[92%]" />
              <div className="skeleton h-4 rounded w-[80%]" />
              <div className="skeleton h-4 rounded w-[60%]" />
            </div>
          )}
          {html ? (
            <div className="prose-mod text-[14px] text-canvas-100/90" dangerouslySetInnerHTML={{ __html: html }} />
          ) : !loadingDetails && (
            <p className="text-[14px] text-canvas-100/85 leading-relaxed">{effective.summary}</p>
          )}
        </section>

        {/* ===== Releases ===== */}
        {details && details.releases.length > 0 && (
          <section className="p-6">
            <h3 className="font-display text-[15px] font-semibold text-canvas-50 mb-2.5">
              Releases <span className="text-canvas-300 font-mono font-normal text-[12px]">({details.releases.length})</span>
            </h3>
            <ul className="space-y-1">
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

      {/* ===== Footer ===== */}
      <footer className="px-6 py-4 border-t border-canvas-700/60 bg-canvas-950 flex flex-wrap gap-2 justify-end">
        <a
          href={modPageUrl(baseMod.modidstr)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-canvas-700 text-canvas-200 hover:text-canvas-50 hover:border-canvas-600 hover:bg-canvas-800/40 text-[13px] font-medium transition-colors"
        >
          <ExternalLink className="size-4" /> Page mod
        </a>
        {latest && (
          <a
            href={downloadUrlForFileId(latest.fileid)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-canvas-800 hover:bg-canvas-700 font-medium text-[13px] text-canvas-50 transition-colors"
          >
            <Download className="size-4" /> Télécharger
          </a>
        )}
        <button
          onClick={() => toggle(baseMod)}
          disabled={pending || (!latest && !inPack)}
          className={cn(
            'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold text-[13px] transition-all',
            inPack
              ? 'bg-brand-500/15 text-brand-200 border border-brand-500/40 hover:bg-brand-500/25'
              : 'bg-brand-500 text-canvas-950 hover:bg-brand-400 shadow-cta',
          )}
        >
          {pending ? <><Loader2 className="size-4 animate-spin" /> Résolution…</>
            : inPack ? <><Check className="size-4" /> Dans le pack</>
            : <><Plus className="size-4" /> Ajouter au pack</>}
        </button>
      </footer>
    </>
  );
}

function DependenciesBlock({
  latest,
  modinfo,
  loadingDetails,
  mods,
  onSelect,
}: {
  latest: ModRelease | null;
  modinfo: ReturnType<typeof useModinfo>;
  loadingDetails: boolean;
  mods: Mod[];
  onSelect: (id: string) => void;
}) {
  if (!latest) {
    return <p className="text-[12px] text-canvas-300">{loadingDetails ? 'Chargement…' : 'Aucun release disponible'}</p>;
  }
  if (modinfo.isLoading) {
    return (
      <div className="space-y-1.5">
        {[0, 1, 2].map(i => (
          <div key={i} className="skeleton h-6 rounded-md" />
        ))}
      </div>
    );
  }
  if (modinfo.isError) {
    return (
      <p className="text-[12px] text-rose-300 inline-flex items-center gap-1.5">
        <AlertTriangle className="size-3.5" /> Extraction échouée
      </p>
    );
  }
  if (modinfo.data && Object.keys(modinfo.data.deps).length === 0) {
    return <p className="text-[12px] text-canvas-300">Aucune dépendance déclarée.</p>;
  }
  if (modinfo.data) {
    return (
      <ul className="space-y-1.5">
        {Object.entries(modinfo.data.deps).map(([depId, version]) => {
          const target = mods.find(m => m.modidstr.toLowerCase() === depId.toLowerCase());
          return (
            <li key={depId} className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-canvas-900/50 border border-canvas-700/60 text-[12px]">
              {target ? (
                <button onClick={() => onSelect(target.modidstr)} className="text-brand-300 hover:text-brand-200 font-medium flex-1 text-left truncate">
                  {target.name}
                </button>
              ) : (
                <span className="flex-1 text-amber-300 inline-flex items-center gap-1.5">
                  <AlertTriangle className="size-3" /> <code className="font-mono">{depId}</code>
                  <span className="text-canvas-300 text-[10px]">(introuvable)</span>
                </span>
              )}
              <span className="text-canvas-300 font-mono tabular text-[11px]">{version}</span>
            </li>
          );
        })}
      </ul>
    );
  }
  return null;
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-500/10 border border-brand-500/25 text-brand-200 text-[11px]">
      {children}
    </span>
  );
}

function Stat({ label, icon: Icon, value, mono }: { label: string; icon?: typeof Download; value: string; mono?: boolean }) {
  return (
    <div className="rounded-[10px] p-3 bg-canvas-900/50 border border-canvas-700/60">
      <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-canvas-300">{label}</p>
      <p className={cn('mt-1 text-[16px] font-semibold text-canvas-50 inline-flex items-center gap-1.5 tabular', mono && 'font-mono')}>
        {Icon && <Icon className="size-3.5" />}
        {value}
      </p>
    </div>
  );
}

function ReleaseRow({ release, selected, onUse, showUseButton }: { release: ModRelease; selected?: boolean; onUse: () => void; showUseButton: boolean }) {
  return (
    <li className={cn(
      'flex items-center gap-2 px-3 py-2 rounded-md text-[12px]',
      selected ? 'bg-brand-500/10 border border-brand-500/30' : 'bg-canvas-900/40 border border-transparent',
    )}>
      <span className="font-mono font-medium text-canvas-50 tabular">{release.modversion}</span>
      <span className="text-canvas-300 truncate flex-1">{release.filename}</span>
      <div className="hidden sm:flex flex-wrap gap-1">
        {release.gameTags.map(t => (
          <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-canvas-950/60 text-brand-300 font-mono">{t}</span>
        ))}
      </div>
      <span className="text-canvas-300 shrink-0">{formatRelative(release.created)}</span>
      {showUseButton && !selected && (
        <button onClick={onUse} className="text-brand-300 hover:text-brand-200 font-medium ml-2">utiliser</button>
      )}
      <a
        href={downloadUrlForFileId(release.fileid)}
        target="_blank"
        rel="noreferrer"
        className="size-6 grid place-items-center text-canvas-300 hover:text-brand-300 rounded transition-colors"
        aria-label="Télécharger"
      >
        <Download className="size-3.5" />
      </a>
    </li>
  );
}

import { Plus, Check, Download, Heart, TrendingUp, Server, Monitor, Globe, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUi } from '@/store/uiStore';
import { useModpack } from '@/store/modpackStore';
import type { Mod } from '@/types/mod';
import { cn } from '@/lib/cn';
import { formatCount, formatRelative, getLogoUrl, highestGameVersion } from '@/lib/format';
import { useData } from './DataContext';
import { usePackActions } from '@/lib/packActions';

interface Props {
  mod: Mod;
}

const SIDE_ICONS = {
  both: Globe,
  client: Monitor,
  server: Server,
} as const;

export function ModCard({ mod }: Props) {
  const { mods } = useData();
  const inPack = useModpack(s => s.has(mod.modidstr));
  const select = useUi(s => s.selectMod);
  const { toggle, isPending } = usePackActions(mods);
  const SideIcon = SIDE_ICONS[mod.side];
  const logo = getLogoUrl(mod.logo);
  const gv = mod.latest ? highestGameVersion(mod.latest.gameTags) : null;
  const loading = isPending(mod.modidstr);

  return (
    <motion.article
      layout
      className={cn(
        'relative group flex flex-col rounded-xl border bg-slate-900/60 overflow-hidden transition-colors',
        inPack ? 'border-brand-500/60 shadow-md shadow-brand-900/30' : 'border-slate-800 hover:border-slate-700',
      )}
    >
      <button
        onClick={() => select(mod.modidstr)}
        className="relative aspect-[16/10] bg-slate-950/60 grid place-items-center overflow-hidden text-left"
        aria-label={`Voir ${mod.name}`}
      >
        {logo ? (
          <img
            src={logo}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className="text-4xl opacity-30">📦</div>
        )}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] font-medium text-slate-300 backdrop-blur inline-flex items-center gap-1">
            <SideIcon className="size-3" />
            {mod.side}
          </span>
          {gv && (
            <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] font-medium text-brand-300 backdrop-blur">
              {gv}
            </span>
          )}
        </div>
      </button>
      <div className="flex-1 flex flex-col p-3 gap-2">
        <button onClick={() => select(mod.modidstr)} className="text-left min-w-0">
          <h3 className="font-semibold text-sm text-slate-100 line-clamp-2 leading-tight group-hover:text-brand-300 transition-colors">
            {mod.name}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">par {mod.author}</p>
        </button>
        <p className="text-xs text-slate-400 line-clamp-2 flex-1">{mod.summary}</p>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1" title="Telechargements">
            <Download className="size-3" />
            {formatCount(mod.downloads)}
          </span>
          <span className="inline-flex items-center gap-1" title="Abonnes">
            <Heart className="size-3" />
            {formatCount(mod.follows)}
          </span>
          <span className="inline-flex items-center gap-1" title="Tendance">
            <TrendingUp className="size-3" />
            {formatCount(mod.trendingpoints)}
          </span>
          <span className="ml-auto opacity-70" title={mod.lastreleased}>
            {formatRelative(mod.lastreleased)}
          </span>
        </div>
        <button
          onClick={() => toggle(mod)}
          disabled={loading}
          className={cn(
            'mt-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors',
            inPack
              ? 'bg-brand-500/15 text-brand-200 border border-brand-500/40 hover:bg-brand-500/20'
              : 'bg-brand-500 text-slate-950 hover:bg-brand-400 disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          {loading ? <><Loader2 className="size-4 animate-spin" /> ...</>
            : inPack ? <><Check className="size-4" /> Dans le pack</>
            : <><Plus className="size-4" /> Ajouter</>}
        </button>
      </div>
    </motion.article>
  );
}

export function ModRow({ mod, variant }: Props & { variant: 'list' | 'compact' }) {
  const { mods } = useData();
  const inPack = useModpack(s => s.has(mod.modidstr));
  const { toggle, isPending } = usePackActions(mods);
  const select = useUi(s => s.selectMod);
  const SideIcon = SIDE_ICONS[mod.side];
  const logo = getLogoUrl(mod.logo);
  const gv = mod.latest ? highestGameVersion(mod.latest.gameTags) : null;
  const loading = isPending(mod.modidstr);

  if (variant === 'compact') {
    return (
      <div className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-lg border',
        inPack ? 'bg-brand-500/10 border-brand-500/30' : 'bg-slate-900/40 border-slate-800',
      )}>
        <button onClick={() => select(mod.modidstr)} className="flex-1 flex items-center gap-3 text-left min-w-0">
          <SideIcon className="size-4 text-slate-500 shrink-0" />
          <span className="font-medium text-sm text-slate-100 truncate">{mod.name}</span>
          <span className="text-[11px] text-slate-500 truncate">{mod.author}</span>
          {gv && <span className="text-[11px] text-brand-300 shrink-0">{gv}</span>}
          <span className="text-[11px] text-slate-500 shrink-0 ml-auto">{formatCount(mod.downloads)}</span>
        </button>
        <button
          onClick={() => toggle(mod)}
          disabled={loading}
          className={cn(
            'size-7 grid place-items-center rounded-md transition-colors',
            inPack ? 'bg-brand-500/20 text-brand-300' : 'bg-slate-800 text-slate-300 hover:bg-slate-700',
          )}
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : inPack ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
        </button>
      </div>
    );
  }

  return (
    <div className={cn(
      'flex items-stretch gap-3 p-2 rounded-lg border',
      inPack ? 'bg-brand-500/10 border-brand-500/30' : 'bg-slate-900/40 border-slate-800',
    )}>
      <button onClick={() => select(mod.modidstr)} className="flex items-center gap-3 flex-1 text-left min-w-0">
        <div className="size-16 shrink-0 rounded-md bg-slate-950 overflow-hidden grid place-items-center">
          {logo ? <img src={logo} alt="" loading="lazy" className="size-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} /> : <div className="text-2xl opacity-30">📦</div>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-100 truncate">{mod.name}</h3>
            {gv && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950/60 text-brand-300 shrink-0">{gv}</span>}
          </div>
          <p className="text-xs text-slate-500 truncate mt-0.5">par {mod.author} · {formatRelative(mod.lastreleased)}</p>
          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{mod.summary}</p>
        </div>
        <div className="hidden md:flex flex-col items-end text-[11px] text-slate-500 shrink-0">
          <span className="inline-flex items-center gap-1"><Download className="size-3" /> {formatCount(mod.downloads)}</span>
          <span className="inline-flex items-center gap-1"><Heart className="size-3" /> {formatCount(mod.follows)}</span>
        </div>
      </button>
      <button
        onClick={() => toggle(mod)}
        disabled={loading}
        className={cn(
          'shrink-0 px-3 rounded-lg text-sm font-medium inline-flex items-center gap-1.5',
          inPack ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30' : 'bg-brand-500 text-slate-950 hover:bg-brand-400',
        )}
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : inPack ? <Check className="size-4" /> : <Plus className="size-4" />}
      </button>
    </div>
  );
}

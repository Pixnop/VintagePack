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
        'relative group flex flex-col rounded-xl border overflow-hidden transition-colors duration-200',
        'bg-canvas-900/50',
        inPack
          ? 'border-brand-500/60 shadow-[0_6px_30px_-16px_rgba(132,204,22,0.35)]'
          : 'border-canvas-700 hover:border-canvas-600 hover:shadow-[0_1px_0_0_rgba(132,204,22,0.18)_inset,0_0_0_1px_rgba(132,204,22,0.25),0_14px_30px_-20px_rgba(132,204,22,0.45)]',
      )}
    >
      {/* Hero — uses object-contain to never crop the mod logo */}
      <button
        onClick={() => select(mod.modidstr)}
        className="relative h-[132px] w-full bg-canvas-950 grid place-items-center overflow-hidden text-left shrink-0"
        aria-label={`Voir ${mod.name}`}
      >
        {logo ? (
          <img
            src={logo}
            alt=""
            loading="lazy"
            className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className="text-3xl opacity-30">📦</div>
        )}
        <div className="absolute top-2 left-2 flex items-center gap-1.5 max-w-[calc(100%-16px)]">
          <span className="inline-flex items-center gap-1 px-1.5 py-[3px] rounded bg-canvas-950/80 backdrop-blur-[4px] text-[10px] font-medium text-canvas-100 truncate">
            <SideIcon className="size-3 shrink-0" />
            <span className="truncate">{mod.side}</span>
          </span>
          {gv && (
            <span className="inline-flex px-1.5 py-[3px] rounded bg-canvas-950/80 backdrop-blur-[4px] text-[10px] font-medium text-brand-300 font-mono truncate">
              {gv}
            </span>
          )}
        </div>
      </button>

      {/* Body — natural height. Card grows to fit summary (up to 8 lines). */}
      <div className="flex flex-col gap-1.5 p-3">
        <button
          onClick={() => select(mod.modidstr)}
          className="block text-left min-w-0"
        >
          <h3 className="text-[13px] font-semibold text-canvas-50 leading-[1.2] line-clamp-2 -tracking-[0.005em] group-hover:text-brand-300 transition-colors break-words">
            {mod.name}
          </h3>
        </button>
        <p className="text-[11px] text-canvas-300 truncate">par {mod.author}</p>
        <p className="text-[12px] text-canvas-200/85 leading-[1.45] line-clamp-[8] break-words">
          {mod.summary}
        </p>
        <div className="mt-auto pt-1 flex items-center gap-2.5 text-[11px] text-canvas-300 tabular overflow-hidden">
          <Stat icon={Download} value={formatCount(mod.downloads)} title="Téléchargements" />
          <Stat icon={Heart} value={formatCount(mod.follows)} title="Abonnés" />
          <Stat icon={TrendingUp} value={formatCount(mod.trendingpoints)} title="Tendance" />
          <span className="ml-auto opacity-75 truncate" title={mod.lastreleased}>
            {formatRelative(mod.lastreleased)}
          </span>
        </div>
        <button
          onClick={() => toggle(mod)}
          disabled={loading}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors',
            inPack
              ? 'bg-brand-500/15 text-brand-200 border border-brand-500/40 hover:bg-brand-500/25'
              : 'bg-brand-500 text-canvas-950 hover:bg-brand-400 disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          {loading ? <><Loader2 className="size-3.5 animate-spin" /> Résolution…</>
            : inPack ? <><Check className="size-3.5" /> Dans le pack</>
            : <><Plus className="size-3.5" /> Ajouter</>}
        </button>
      </div>
    </motion.article>
  );
}

function Stat({ icon: Icon, value, title }: { icon: typeof Download; value: string; title: string }) {
  return (
    <span className="inline-flex items-center gap-1 shrink-0" title={title}>
      <Icon className="size-3" />
      <span>{value}</span>
    </span>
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
        'flex items-center gap-3 px-3 h-12 rounded-lg border transition-colors',
        inPack
          ? 'bg-brand-500/10 border-brand-500/30'
          : 'bg-canvas-900/40 border-canvas-700 hover:border-canvas-600',
      )}>
        <button onClick={() => select(mod.modidstr)} className="flex-1 flex items-center gap-3 text-left min-w-0">
          <SideIcon className="size-4 text-canvas-300 shrink-0" />
          <span className="font-medium text-[13px] text-canvas-50 truncate">{mod.name}</span>
          <span className="text-[11px] text-canvas-300 truncate hidden sm:inline">par {mod.author}</span>
          {gv && <span className="text-[11px] text-brand-300 font-mono shrink-0">{gv}</span>}
          <span className="text-[11px] text-canvas-300 font-mono tabular shrink-0 ml-auto">{formatCount(mod.downloads)}</span>
        </button>
        <button
          onClick={() => toggle(mod)}
          disabled={loading}
          className={cn(
            'size-7 grid place-items-center rounded-md transition-colors shrink-0',
            inPack ? 'bg-brand-500/20 text-brand-300' : 'bg-canvas-800 text-canvas-100 hover:bg-canvas-700',
          )}
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : inPack ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
        </button>
      </div>
    );
  }

  return (
    <div className={cn(
      'flex items-stretch gap-3 p-2.5 h-[84px] rounded-lg border transition-colors',
      inPack
        ? 'bg-brand-500/10 border-brand-500/30'
        : 'bg-canvas-900/40 border-canvas-700 hover:border-canvas-600',
    )}>
      <button onClick={() => select(mod.modidstr)} className="flex items-center gap-3 flex-1 text-left min-w-0">
        <div className="size-16 shrink-0 rounded-md bg-canvas-950 overflow-hidden grid place-items-center border border-canvas-700">
          {logo
            ? <img src={logo} alt="" loading="lazy" className="size-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            : <div className="text-2xl opacity-30">📦</div>}
        </div>
        <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-semibold text-canvas-50 truncate">{mod.name}</h3>
            {gv && <span className="text-[10px] px-1.5 py-0.5 rounded bg-canvas-950/60 text-brand-300 font-mono shrink-0">{gv}</span>}
          </div>
          <p className="text-xs text-canvas-300 truncate">par {mod.author} · {formatRelative(mod.lastreleased)}</p>
          <p className="text-xs text-canvas-200/85 truncate">{mod.summary}</p>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1 text-[11px] text-canvas-300 tabular shrink-0 self-center">
          <span className="inline-flex items-center gap-1"><Download className="size-3" /> {formatCount(mod.downloads)}</span>
          <span className="inline-flex items-center gap-1"><Heart className="size-3" /> {formatCount(mod.follows)}</span>
        </div>
      </button>
      <button
        onClick={() => toggle(mod)}
        disabled={loading}
        className={cn(
          'shrink-0 px-3.5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5 self-stretch',
          inPack
            ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
            : 'bg-brand-500 text-canvas-950 hover:bg-brand-400',
        )}
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : inPack ? <Check className="size-4" /> : <Plus className="size-4" />}
      </button>
    </div>
  );
}

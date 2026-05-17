import { useMemo } from 'react';
import { Search, X, RefreshCcw, LayoutGrid, List, Rows3, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUi } from '@/store/uiStore';
import { collectAllGameVersions, collectAllTags } from '@/lib/filters';
import type { ModSide } from '@/types/mod';
import { cn } from '@/lib/cn';
import { useData } from './DataContext';

const SIDES: { value: ModSide | 'any'; label: string; icon: string }[] = [
  { value: 'any', label: 'Tous', icon: '·' },
  { value: 'both', label: 'C+S', icon: '⇄' },
  { value: 'client', label: 'Client', icon: '◐' },
  { value: 'server', label: 'Serveur', icon: '◑' },
];

const VIEWS = [
  { mode: 'grid' as const, Icon: LayoutGrid, label: 'Grille' },
  { mode: 'list' as const, Icon: List, label: 'Liste' },
  { mode: 'compact' as const, Icon: Rows3, label: 'Compact' },
];

export function Sidebar() {
  const { mods } = useData();
  const filters = useUi(s => s.filters);
  const setFilters = useUi(s => s.setFilters);
  const reset = useUi(s => s.resetFilters);
  const view = useUi(s => s.view);
  const setView = useUi(s => s.setView);

  const allTags = useMemo(() => collectAllTags(mods), [mods]);
  const allVersions = useMemo(() => collectAllGameVersions(mods), [mods]);

  return (
    <aside className="h-full overflow-y-auto border-r border-canvas-700/50">
      <div className="p-5 space-y-7">
        {/* ===== Search ===== */}
        <label className="relative block">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-canvas-300 pointer-events-none" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => setFilters({ query: e.target.value })}
            placeholder="Rechercher un mod..."
            className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-canvas-900/90 border border-canvas-700/60 focus:border-brand-500/60 focus:bg-canvas-900 focus:ring-2 focus:ring-brand-500/10 outline-none text-sm placeholder:text-canvas-300 transition-all"
          />
          {filters.query ? (
            <button
              onClick={() => setFilters({ query: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 grid place-items-center rounded text-canvas-300 hover:text-canvas-50 hover:bg-canvas-700/70 transition-colors"
              aria-label="Effacer"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-canvas-300 bg-canvas-900 border border-canvas-700 px-1.5 py-0.5 rounded">
              fuzzy
            </kbd>
          )}
        </label>

        {/* ===== View modes ===== */}
        <Section label="Affichage">
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-canvas-900/80 border border-canvas-700/60">
            {VIEWS.map(({ mode, Icon, label }) => (
              <button
                key={mode}
                onClick={() => setView(mode)}
                className={cn(
                  'relative flex items-center justify-center gap-1.5 py-2 rounded-md text-[11px] font-medium transition-colors',
                  view === mode ? 'text-canvas-950' : 'text-canvas-300 hover:text-canvas-50',
                )}
                aria-label={label}
              >
                {view === mode && (
                  <motion.div
                    layoutId="view-active"
                    className="absolute inset-0 bg-brand-500 rounded-md shadow-sm"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative inline-flex items-center gap-1.5">
                  <Icon className="size-3.5" />
                  <span className="hidden xl:inline">{label}</span>
                </span>
              </button>
            ))}
          </div>
        </Section>

        {/* ===== Sort ===== */}
        <Section label="Trier par">
          <SelectBox
            value={filters.sort}
            onChange={(v) => setFilters({ sort: v as typeof filters.sort })}
            options={[
              ['trending', 'Tendances'],
              ['downloads', 'Telechargements'],
              ['follows', 'Abonnes'],
              ['updated', 'Recemment mis a jour'],
              ['name', 'Nom (A-Z)'],
            ]}
          />
        </Section>

        {/* ===== Side ===== */}
        <Section label="Cote du mod">
          <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-canvas-900/80 border border-canvas-700/60">
            {SIDES.map((s) => (
              <button
                key={s.value}
                onClick={() => setFilters({ side: s.value })}
                className={cn(
                  'relative py-2 rounded-md text-[11px] font-medium transition-colors',
                  filters.side === s.value ? 'text-canvas-950' : 'text-canvas-300 hover:text-canvas-50',
                )}
                title={s.label}
              >
                {filters.side === s.value && (
                  <motion.div
                    layoutId="side-active"
                    className="absolute inset-0 bg-brand-500 rounded-md"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative">{s.label}</span>
              </button>
            ))}
          </div>
        </Section>

        {/* ===== Game version ===== */}
        <Section label="Version du jeu">
          <SelectBox
            value={filters.gameVersion ?? ''}
            onChange={(v) => setFilters({ gameVersion: v || null })}
            options={[['', 'Toutes versions'], ...allVersions.map((v): [string, string] => [v, v])]}
          />
        </Section>

        {/* ===== Tags ===== */}
        <Section
          label="Categories"
          aside={
            filters.tags.length > 0 && (
              <button
                onClick={() => setFilters({ tags: [] })}
                className="text-[10px] uppercase tracking-wider text-brand-400 hover:text-brand-300"
              >
                effacer ({filters.tags.length})
              </button>
            )
          }
        >
          <div className="flex flex-wrap gap-1.5">
            {allTags.slice(0, 32).map(({ tag, count }) => {
              const active = filters.tags.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => {
                    const next = active ? filters.tags.filter(t => t !== tag) : [...filters.tags, tag];
                    setFilters({ tags: next });
                  }}
                  className={cn(
                    'group relative px-2 py-1 rounded-md text-[11px] font-medium border transition-all',
                    active
                      ? 'bg-brand-500/15 border-brand-500/50 text-brand-200 shadow-[inset_0_0_0_1px_rgba(132,204,22,0.1)]'
                      : 'bg-canvas-900/50 border-canvas-700/60 text-canvas-200 hover:border-canvas-600 hover:text-canvas-50 hover:bg-canvas-800/60',
                  )}
                >
                  <span>{tag}</span>
                  <span className={cn('ml-1 font-mono', active ? 'text-brand-300/70' : 'text-canvas-300')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <button
          onClick={reset}
          className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-canvas-700/60 text-canvas-300 hover:text-canvas-50 hover:border-canvas-600 hover:bg-canvas-800/40 text-xs transition-colors"
        >
          <RefreshCcw className="size-3.5" />
          Reinitialiser les filtres
        </button>
      </div>
    </aside>
  );
}

function Section({ label, aside, children }: { label: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[10px] uppercase tracking-[0.18em] text-canvas-300 font-semibold">
          {label}
        </h3>
        {aside}
      </div>
      {children}
    </div>
  );
}

function SelectBox({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none pl-3 pr-9 py-2 rounded-lg bg-canvas-900/80 border border-canvas-700/60 focus:border-brand-500/60 outline-none text-sm cursor-pointer hover:border-canvas-600 transition-colors"
      >
        {options.map(([v, label]) => (
          <option key={v} value={v} className="bg-canvas-900">{label}</option>
        ))}
      </select>
      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-canvas-300 pointer-events-none" />
    </div>
  );
}

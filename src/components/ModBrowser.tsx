import { useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useUi } from '@/store/uiStore';
import { applyFilters } from '@/lib/filters';
import { ModCard, ModRow } from './ModCard';
import { useData } from './DataContext';
import type { Mod } from '@/types/mod';

export function ModBrowser() {
  const { mods } = useData();
  const filters = useUi(s => s.filters);
  const view = useUi(s => s.view);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => applyFilters(mods, filters), [mods, filters]);

  return (
    <main ref={containerRef} className="flex-1 min-h-0 lg:max-h-[calc(100vh-57px)] overflow-y-auto">
      <div className="px-4 lg:px-6 py-4 sticky top-0 bg-slate-950/85 backdrop-blur z-10 border-b border-slate-800/60">
        <p className="text-sm text-slate-400">
          <span className="text-slate-100 font-semibold">{filtered.length.toLocaleString('fr-FR')}</span> mods{' '}
          {filtered.length !== mods.length && (
            <span className="text-slate-500">/ {mods.length.toLocaleString('fr-FR')}</span>
          )}
        </p>
      </div>
      {filtered.length === 0 ? (
        <div className="p-12 text-center text-slate-500">
          <p>Aucun mod ne correspond aux filtres.</p>
        </div>
      ) : view === 'grid' ? (
        <GridView filtered={filtered} parentRef={containerRef} />
      ) : (
        <ListView filtered={filtered} parentRef={containerRef} variant={view as 'list' | 'compact'} />
      )}
    </main>
  );
}

interface ViewProps {
  filtered: Mod[];
  parentRef: React.RefObject<HTMLDivElement | null>;
}

function GridView({ filtered, parentRef }: ViewProps) {
  const ROW_HEIGHT = 300;
  const COLS = useColumns();
  const rowCount = Math.ceil(filtered.length / COLS);

  const virt = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 4,
  });

  return (
    <div className="px-4 lg:px-6 py-4">
      <div style={{ height: virt.getTotalSize(), position: 'relative', width: '100%' }}>
        {virt.getVirtualItems().map((vRow) => {
          const start = vRow.index * COLS;
          const items = filtered.slice(start, start + COLS);
          return (
            <div
              key={vRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${vRow.start}px)`,
              }}
              className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 pb-3"
            >
              {items.map(mod => (
                <ModCard key={mod.modid} mod={mod} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ filtered, parentRef, variant }: ViewProps & { variant: 'list' | 'compact' }) {
  const ROW = variant === 'compact' ? 56 : 92;
  const virt = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW,
    overscan: 8,
  });

  return (
    <div className="px-4 lg:px-6 py-4">
      <div style={{ height: virt.getTotalSize(), position: 'relative', width: '100%' }}>
        {virt.getVirtualItems().map((vItem) => {
          const mod = filtered[vItem.index];
          return (
            <div
              key={vItem.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${vItem.start}px)`,
                height: vItem.size,
              }}
              className="pb-2"
            >
              <ModRow mod={mod} variant={variant} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function useColumns(): number {
  if (typeof window === 'undefined') return 4;
  const w = window.innerWidth;
  if (w >= 1536) return 5;
  if (w >= 1280) return 4;
  if (w >= 768) return 3;
  return 2;
}

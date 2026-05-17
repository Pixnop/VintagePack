import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Masonry,
  type RenderComponentProps,
} from 'masonic';
import { Search } from 'lucide-react';
import { useUi } from '@/store/uiStore';
import { applyFilters } from '@/lib/filters';
import { ModCard, ModRow } from './ModCard';
import { useData } from './DataContext';
import type { Mod } from '@/types/mod';

const GRID_GAP = 14;
const CARD_MIN_WIDTH = 220;
const ROW_HEIGHT_LIST = 96;
const ROW_HEIGHT_COMPACT = 56;
const SIDE_PADDING = 24;

export function ModBrowser() {
  const { mods } = useData();
  const filters = useUi(s => s.filters);
  const view = useUi(s => s.view);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => applyFilters(mods, filters), [mods, filters]);

  return (
    <main ref={containerRef} className="h-full flex flex-col min-h-0 overflow-y-auto bg-canvas-950">
      <BrowserBar filtered={filtered.length} total={mods.length} />
      {filtered.length === 0 ? (
        <EmptyState query={filters.query} />
      ) : view === 'grid' ? (
        <GridView filtered={filtered} parentRef={containerRef} />
      ) : (
        <ListView filtered={filtered} parentRef={containerRef} variant={view as 'list' | 'compact'} />
      )}
    </main>
  );
}

function BrowserBar({ filtered, total }: { filtered: number; total: number }) {
  return (
    <div className="sticky top-0 z-10 px-5 lg:px-6 py-3 bg-canvas-950/85 backdrop-blur border-b border-canvas-700/50">
      <p className="text-xs text-canvas-300">
        <strong className="text-canvas-50 font-mono tabular">{filtered.toLocaleString('fr-FR')}</strong>{' '}
        mods
        {filtered !== total && (
          <span className="text-canvas-300/70 font-mono"> / {total.toLocaleString('fr-FR')}</span>
        )}
      </p>
    </div>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex-1 grid place-items-center px-6 py-20">
      <div className="text-center max-w-sm">
        <div className="mx-auto size-14 rounded-2xl bg-canvas-900 border border-canvas-700 grid place-items-center mb-4">
          <Search className="size-6 text-canvas-300" />
        </div>
        <h3 className="font-display text-xl text-canvas-50 mb-1">Aucun résultat</h3>
        <p className="text-sm text-canvas-300 leading-relaxed">
          {query
            ? <>Rien ne correspond à <code className="font-mono text-brand-300">«&nbsp;{query}&nbsp;»</code>. Essaie un autre terme ou retire un filtre.</>
            : 'Aucun mod ne correspond aux filtres en cours.'}
        </p>
      </div>
    </div>
  );
}

function useContainerWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 1024;
    return ref.current?.clientWidth || window.innerWidth || 1024;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const initial = el.clientWidth;
    if (initial > 0) setWidth(initial);
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
        if (w > 0) setWidth(w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

interface ViewProps {
  filtered: Mod[];
  parentRef: React.RefObject<HTMLDivElement | null>;
}

function GridView({ filtered, parentRef }: ViewProps) {
  const width = useContainerWidth(parentRef);
  const columnCount = useMemo(() => {
    const available = Math.max(0, width - SIDE_PADDING * 2);
    const cols = Math.floor((available + GRID_GAP) / (CARD_MIN_WIDTH + GRID_GAP));
    return Math.max(1, cols);
  }, [width]);

  const renderCard = useCallback(
    ({ data }: RenderComponentProps<Mod>) => <ModCard mod={data} />,
    [],
  );

  return (
    <div className="px-5 lg:px-6 py-4">
      <Masonry<Mod>
        // Re-mount when columns or filter set change so internal positioner
        // state stays consistent. masonic caches measured heights by item key,
        // but column count changes require a fresh positioner.
        key={`${columnCount}-${filtered.length}`}
        items={filtered}
        columnGutter={GRID_GAP}
        rowGutter={GRID_GAP}
        columnCount={columnCount}
        overscanBy={4}
        itemKey={(item) => item.modid}
        render={renderCard}
      />
    </div>
  );
}

function ListView({ filtered, parentRef, variant }: ViewProps & { variant: 'list' | 'compact' }) {
  const ROW = variant === 'compact' ? ROW_HEIGHT_COMPACT : ROW_HEIGHT_LIST;
  const virt = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW,
    overscan: 8,
  });

  return (
    <div className="px-5 lg:px-6 py-4">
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
                paddingBottom: 8,
              }}
            >
              <ModRow mod={mod} variant={variant} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

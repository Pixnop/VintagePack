import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FilterState } from '@/lib/filters';
import { DEFAULT_FILTERS } from '@/lib/filters';

export type Theme = 'dark' | 'light' | 'system';
export type ViewMode = 'grid' | 'list' | 'compact';

interface UiState {
  theme: Theme;
  view: ViewMode;
  panelOpen: boolean;
  filters: FilterState;
  selectedModidstr: string | null;
  /** Persisted panel sizes (percentages, must sum to 100). */
  panelSizes: [number, number, number];
  setTheme: (t: Theme) => void;
  setView: (v: ViewMode) => void;
  setPanelOpen: (open: boolean) => void;
  setFilters: (next: Partial<FilterState>) => void;
  resetFilters: () => void;
  selectMod: (id: string | null) => void;
  setPanelSizes: (sizes: number[]) => void;
}

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      theme: 'dark',
      view: 'grid',
      panelOpen: false,
      filters: { ...DEFAULT_FILTERS },
      selectedModidstr: null,
      panelSizes: [18, 56, 26],
      setTheme: (theme) => set({ theme }),
      setView: (view) => set({ view }),
      setPanelOpen: (panelOpen) => set({ panelOpen }),
      setFilters: (next) => set((s) => ({ filters: { ...s.filters, ...next } })),
      resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),
      selectMod: (selectedModidstr) => set({ selectedModidstr }),
      setPanelSizes: (sizes) => set({ panelSizes: sizes as [number, number, number] }),
    }),
    {
      name: 'vintagepack:ui',
      partialize: (s) => ({ theme: s.theme, view: s.view, filters: s.filters, panelSizes: s.panelSizes }),
    },
  ),
);

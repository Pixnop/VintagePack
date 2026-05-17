import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PackEntry } from '@/lib/modpack';

interface ModpackState {
  name: string;
  description: string;
  gameVersion: string | null;
  entries: PackEntry[];

  setName: (name: string) => void;
  setDescription: (d: string) => void;
  setGameVersion: (v: string | null) => void;

  has: (modidstr: string) => boolean;
  remove: (modidstr: string) => void;
  setEntryRelease: (modidstr: string, release: { fileid: number; filename: string; modversion: string }) => void;
  pin: (modidstr: string, pinned: boolean) => void;
  clear: () => void;
  loadEntries: (entries: PackEntry[]) => void;
  load: (state: Partial<Pick<ModpackState, 'name' | 'description' | 'gameVersion' | 'entries'>>) => void;
}

export const useModpack = create<ModpackState>()(
  persist(
    (set, get) => ({
      name: 'Mon modpack',
      description: '',
      gameVersion: null,
      entries: [],

      setName: (name) => set({ name }),
      setDescription: (description) => set({ description }),
      setGameVersion: (gameVersion) => set({ gameVersion }),

      has: (modidstr) => get().entries.some(e => e.modidstr.toLowerCase() === modidstr.toLowerCase()),

      remove: (modidstr) => {
        const id = modidstr.toLowerCase();
        set({ entries: get().entries.filter(e => e.modidstr.toLowerCase() !== id) });
      },

      setEntryRelease: (modidstr, release) => {
        const id = modidstr.toLowerCase();
        set({
          entries: get().entries.map(e =>
            e.modidstr.toLowerCase() === id ? { ...e, ...release } : e,
          ),
        });
      },

      pin: (modidstr, pinned) => {
        const id = modidstr.toLowerCase();
        set({
          entries: get().entries.map(e =>
            e.modidstr.toLowerCase() === id ? { ...e, pinned } : e,
          ),
        });
      },

      clear: () => set({ entries: [], name: 'Mon modpack', description: '', gameVersion: null }),

      loadEntries: (entries) => set({ entries }),

      load: (state) => set(s => ({
        name: state.name ?? s.name,
        description: state.description ?? s.description,
        gameVersion: state.gameVersion ?? s.gameVersion,
        entries: state.entries ?? s.entries,
      })),
    }),
    { name: 'vintagepack:modpack' },
  ),
);

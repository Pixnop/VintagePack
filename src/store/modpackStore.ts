import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ModpackMod, Modpack } from '../types/mod';

interface ModpackState {
  // Modpack actuel
  name: string;
  description: string;
  gameVersion: string;
  mods: ModpackMod[];

  // Actions
  setName: (name: string) => void;
  setDescription: (description: string) => void;
  setGameVersion: (version: string) => void;

  addMod: (mod: ModpackMod) => void;
  removeMod: (modidstr: string) => void;
  updateModVersion: (modidstr: string, version: string, fileid: number, filename: string) => void;
  clearMods: () => void;

  hasMod: (modidstr: string) => boolean;

  // Import/Export
  exportModpack: () => Modpack;
  importModpack: (modpack: Modpack) => void;
}

export const useModpackStore = create<ModpackState>()(
  persist(
    (set, get) => ({
      name: 'Mon Modpack',
      description: '',
      gameVersion: '',
      mods: [],

      setName: (name) => set({ name }),
      setDescription: (description) => set({ description }),
      setGameVersion: (gameVersion) => set({ gameVersion }),

      addMod: (mod) => set((state) => {
        if (state.mods.some(m => m.modidstr === mod.modidstr)) {
          return state;
        }
        return { mods: [...state.mods, mod] };
      }),

      removeMod: (modidstr) => set((state) => ({
        mods: state.mods.filter(m => m.modidstr !== modidstr)
      })),

      updateModVersion: (modidstr, version, fileid, filename) => set((state) => ({
        mods: state.mods.map(m =>
          m.modidstr === modidstr
            ? { ...m, version, fileid, filename }
            : m
        )
      })),

      clearMods: () => set({ mods: [] }),

      hasMod: (modidstr) => get().mods.some(m => m.modidstr === modidstr),

      exportModpack: () => {
        const state = get();
        return {
          name: state.name,
          description: state.description,
          gameVersion: state.gameVersion,
          created: new Date().toISOString(),
          mods: state.mods
        };
      },

      importModpack: (modpack) => set({
        name: modpack.name,
        description: modpack.description,
        gameVersion: modpack.gameVersion,
        mods: modpack.mods
      })
    }),
    {
      name: 'vintagepack-storage'
    }
  )
);

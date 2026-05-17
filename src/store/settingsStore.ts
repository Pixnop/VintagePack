import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  /** Custom mods folder. If null, the auto-detected one is used. */
  customFolder: string | null;
  /** Currently active profile ID (null = unsaved current state). */
  activeProfileId: string | null;
  /** Show advanced install options. */
  showAdvanced: boolean;
  /** Auto-resolve dependencies when adding mods. */
  autoResolveDeps: boolean;

  setCustomFolder: (path: string | null) => void;
  setActiveProfile: (id: string | null) => void;
  setShowAdvanced: (v: boolean) => void;
  setAutoResolveDeps: (v: boolean) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      customFolder: null,
      activeProfileId: null,
      showAdvanced: false,
      autoResolveDeps: true,
      setCustomFolder: (customFolder) => set({ customFolder }),
      setActiveProfile: (activeProfileId) => set({ activeProfileId }),
      setShowAdvanced: (showAdvanced) => set({ showAdvanced }),
      setAutoResolveDeps: (autoResolveDeps) => set({ autoResolveDeps }),
    }),
    { name: 'vintagepack:settings' },
  ),
);

/** Resolves the effective mods folder to use (custom > auto-detected). */
export function useEffectiveFolder(detected: string | null | undefined): string | null {
  const custom = useSettings(s => s.customFolder);
  return custom ?? detected ?? null;
}

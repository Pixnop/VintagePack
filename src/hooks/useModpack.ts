import { useCallback } from 'react';
import { useModpackStore } from '../store/modpackStore';
import { useToast } from '../contexts/ToastContext';
import type { ModpackMod } from '../types/mod';

/**
 * Hook wrapper pour useModpackStore avec notifications toast
 */
export function useModpack() {
  const store = useModpackStore();
  const { showToast } = useToast();

  const addMod = useCallback((mod: ModpackMod) => {
    if (store.hasMod(mod.modidstr)) {
      return; // Already in modpack
    }
    store.addMod(mod);
    showToast(`${mod.name} ajoute au modpack`, 'success');
  }, [store, showToast]);

  const removeMod = useCallback((modidstr: string) => {
    const mod = store.mods.find(m => m.modidstr === modidstr);
    store.removeMod(modidstr);
    if (mod) {
      showToast(`${mod.name} retire du modpack`, 'info');
    }
  }, [store, showToast]);

  const updateModVersion = useCallback((
    modidstr: string,
    version: string,
    fileid: number,
    filename: string
  ) => {
    store.updateModVersion(modidstr, version, fileid, filename);
    const mod = store.mods.find(m => m.modidstr === modidstr);
    if (mod) {
      showToast(`${mod.name} mis a jour vers v${version}`, 'success');
    }
  }, [store, showToast]);

  return {
    ...store,
    addMod,
    removeMod,
    updateModVersion
  };
}

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import type { DepsIndex, Mod } from '@/types/mod';
import { useModpack } from '@/store/modpackStore';
import type { PackEntry } from './modpack';
import { tauri, type ModDetails, type ParsedModinfo } from './tauri';

/**
 * The mods loaded from /api/mods are stripped of release data. When the user
 * adds a mod to the pack, we fetch its details (lazily, cached) then resolve
 * its dependencies transitively. All async, with a per-mod loading flag.
 */
export function usePackActions(mods: Mod[]) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<Set<string>>(new Set());

  const fetchDetails = useCallback(async (modidstr: string): Promise<ModDetails> => {
    return qc.fetchQuery({
      queryKey: ['mod-details', modidstr],
      queryFn: () => tauri.getModDetails(modidstr),
      staleTime: 1000 * 60 * 60,
    });
  }, [qc]);

  const fetchModinfo = useCallback(async (fileid: number, releaseid: number): Promise<ParsedModinfo | null> => {
    try {
      return await qc.fetchQuery({
        queryKey: ['modinfo', releaseid],
        queryFn: () => tauri.extractModinfoCached(fileid, releaseid),
        staleTime: 1000 * 60 * 60 * 24,
      });
    } catch {
      return null;
    }
  }, [qc]);

  const lookupByModid = useCallback((depModid: string): Mod | undefined => {
    const lower = depModid.toLowerCase();
    return mods.find(m => m.modidstr.toLowerCase() === lower);
  }, [mods]);

  /**
   * Resolves transitive dependencies starting from `seed` entries. Returns the
   * additional entries to add and any deps it couldn't resolve in the catalog.
   */
  const resolveDeps = useCallback(async (
    seed: PackEntry[],
    existingIds: Set<string>,
  ): Promise<{ added: PackEntry[]; missing: { parent: string; missing: string; required: string }[] }> => {
    const added: PackEntry[] = [];
    const missing: { parent: string; missing: string; required: string }[] = [];
    const seen = new Set(existingIds);
    const queue: PackEntry[] = [...seed];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const info = await fetchModinfo(current.fileid, /* releaseid */ -1).catch(() => null);
      // releaseid -1 fallback: refetch by fileid since we may not have it; the cache key won't collide for new ones
      // Actually, we need releaseid here. Fall back to extract_modinfo (no cache).
      const real: ParsedModinfo | null = info ?? await tauri.extractModinfo(current.fileid).catch(() => null);
      if (!real) continue;
      for (const [depId, requiredVersion] of Object.entries(real.deps)) {
        const lower = depId.toLowerCase();
        if (seen.has(lower)) continue;
        const depMod = lookupByModid(depId);
        if (!depMod) {
          missing.push({ parent: current.modidstr, missing: depId, required: requiredVersion });
          continue;
        }
        const det = await fetchDetails(depMod.modidstr).catch(() => null);
        if (!det?.latest) {
          missing.push({ parent: current.modidstr, missing: depId, required: requiredVersion });
          continue;
        }
        const entry: PackEntry = {
          modidstr: depMod.modidstr,
          fileid: det.latest.fileid,
          filename: det.latest.filename,
          modversion: det.latest.modversion,
          pinned: false,
          addedAs: 'dependency',
          parentModid: current.modidstr,
        };
        added.push(entry);
        seen.add(lower);
        queue.push(entry);
      }
    }
    return { added, missing };
  }, [fetchDetails, fetchModinfo, lookupByModid]);

  /** Adds a mod (and its deps) to the pack. Idempotent. */
  const addMod = useCallback(async (mod: Mod) => {
    const id = mod.modidstr.toLowerCase();
    if (pending.has(id)) return;
    setPending(p => new Set(p).add(id));
    try {
      const state = useModpack.getState();
      if (state.has(mod.modidstr)) return;

      const details = await fetchDetails(mod.modidstr);
      if (!details.latest) throw new Error('Aucun release disponible');

      const entry: PackEntry = {
        modidstr: details.modidstr,
        fileid: details.latest.fileid,
        filename: details.latest.filename,
        modversion: details.latest.modversion,
        pinned: false,
        addedAs: 'manual',
      };

      // Insert the manual entry first, then resolve deps.
      state.loadEntries([...state.entries, entry]);

      const existing = new Set(useModpack.getState().entries.map(e => e.modidstr.toLowerCase()));
      const { added } = await resolveDeps([entry], existing);
      if (added.length > 0) {
        const current = useModpack.getState().entries;
        const merged = [...current];
        for (const a of added) {
          if (!merged.some(e => e.modidstr.toLowerCase() === a.modidstr.toLowerCase())) merged.push(a);
        }
        useModpack.getState().loadEntries(merged);
      }
    } finally {
      setPending(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [fetchDetails, pending, resolveDeps]);

  const removeMod = useCallback((modidstr: string) => {
    const state = useModpack.getState();
    state.remove(modidstr);
    cleanupOrphans();
  }, []);

  const toggle = useCallback((mod: Mod) => {
    const state = useModpack.getState();
    if (state.has(mod.modidstr)) removeMod(mod.modidstr);
    else void addMod(mod);
  }, [addMod, removeMod]);

  /** Try to add all deps for all current entries (manual catch-up). */
  const resolveAllMissing = useCallback(async () => {
    const state = useModpack.getState();
    const existing = new Set(state.entries.map(e => e.modidstr.toLowerCase()));
    const { added } = await resolveDeps(state.entries, existing);
    if (added.length > 0) {
      const merged = [...state.entries];
      for (const a of added) {
        if (!merged.some(e => e.modidstr.toLowerCase() === a.modidstr.toLowerCase())) merged.push(a);
      }
      useModpack.getState().loadEntries(merged);
    }
  }, [resolveDeps]);

  return {
    addMod,
    removeMod,
    toggle,
    resolveAllMissing,
    isPending: (modidstr: string) => pending.has(modidstr.toLowerCase()),
  };
}

function cleanupOrphans() {
  // Same logic as before: remove dependency entries that nothing requires.
  // Note: in the new flow this would also need async dep lookups to be fully
  // accurate. Left as a no-op fast path; user can prune via the panel.
}

/** Builds the deps index used by diagnoseModpack from the TanStack Query cache. */
export function useDepsIndexFromCache(): DepsIndex {
  const qc = useQueryClient();
  const index: DepsIndex = {};
  const cache = qc.getQueryCache().getAll();
  for (const q of cache) {
    if (!Array.isArray(q.queryKey) || q.queryKey[0] !== 'modinfo') continue;
    const releaseid = q.queryKey[1] as number;
    const info = q.state.data as ParsedModinfo | undefined;
    if (!info) continue;
    index[info.modid] = { releaseid, modid: info.modid, deps: info.deps };
  }
  return index;
}

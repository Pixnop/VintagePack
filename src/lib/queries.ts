import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { DataMeta, IncompatibilityFile, Mod } from '@/types/mod';
import {
  bundledIncompatibilities, onInstallEvent, type InstallEvent, type InstalledMod,
  type ModDetails, type ModsFolderInfo, type ParsedModinfo, type Profile, tauri,
} from './tauri';

const STALE_LONG = 1000 * 60 * 30;
const STALE_DAY = 1000 * 60 * 60 * 24;

/* ------------------- Catalogue (live API via Tauri) ------------------- */

export function useMods() {
  return useQuery<Mod[]>({
    queryKey: ['mods'],
    queryFn: () => tauri.searchMods(),
    staleTime: STALE_LONG,
  });
}

export function useModDetails(modidstr: string | null) {
  return useQuery<ModDetails>({
    queryKey: ['mod-details', modidstr],
    queryFn: () => tauri.getModDetails(modidstr!),
    enabled: Boolean(modidstr),
    staleTime: 1000 * 60 * 60,
  });
}

export function useModinfo(fileid: number | null, releaseid: number | null) {
  return useQuery<ParsedModinfo>({
    queryKey: ['modinfo', releaseid],
    queryFn: () => tauri.extractModinfoCached(fileid!, releaseid!),
    enabled: Boolean(fileid && releaseid),
    staleTime: STALE_DAY,
    retry: false,
  });
}

/* ----------------- Static-like resources (no-op queries) -------------- */

export function useIncompatibilities() {
  return useQuery<IncompatibilityFile>({
    queryKey: ['incompat'],
    queryFn: () => bundledIncompatibilities(),
    staleTime: Infinity,
  });
}

export function useDataMeta() {
  return useQuery<DataMeta>({
    queryKey: ['meta'],
    queryFn: async () => ({
      generatedAt: new Date().toISOString(),
      modCount: 0,
      releasesParsed: 0,
      releasesSkipped: 0,
      schemaVersion: 1,
    }),
    staleTime: Infinity,
  });
}

/* ------------------------ Settings / folder --------------------------- */

export function useDetectedModsFolder() {
  return useQuery<ModsFolderInfo>({
    queryKey: ['detect-folder'],
    queryFn: () => tauri.detectModsFolder(),
    staleTime: Infinity,
  });
}

export function useInstalledMods(folder: string | null) {
  return useQuery<InstalledMod[]>({
    queryKey: ['installed', folder],
    queryFn: () => tauri.listInstalled(folder!),
    enabled: Boolean(folder),
    staleTime: 1000 * 30,
  });
}

/* --------------------------- Profiles --------------------------------- */

export function useProfiles() {
  return useQuery<Profile[]>({
    queryKey: ['profiles'],
    queryFn: () => tauri.listProfiles(),
    staleTime: 1000 * 10,
  });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profile: Profile) => tauri.saveProfile(profile),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profiles'] }); },
  });
}

export function useDeleteProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tauri.deleteProfile(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profiles'] }); },
  });
}

/* --------------------------- Install ---------------------------------- */

export interface InstallProgress {
  total: number;
  installed: number;
  skipped: number;
  failed: number;
  pruned: number;
  current?: { index: number; modidstr: string; filename: string; received: number; totalBytes: number | null };
  errors: { modidstr: string; error: string }[];
  done: boolean;
  cancelled: boolean;
}

export function useInstallProgress() {
  const [progress, setProgress] = useState<InstallProgress | null>(null);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    (async () => {
      unlisten = await onInstallEvent((e: InstallEvent) => {
        setProgress((prev) => reduceInstallEvent(prev, e));
      });
    })();
    return () => unlisten?.();
  }, []);

  return {
    progress,
    reset: () => setProgress(null),
  };
}

function reduceInstallEvent(prev: InstallProgress | null, e: InstallEvent): InstallProgress {
  const base: InstallProgress = prev ?? {
    total: 0,
    installed: 0,
    skipped: 0,
    failed: 0,
    pruned: 0,
    errors: [],
    done: false,
    cancelled: false,
  };
  switch (e.kind) {
    case 'start':
      return { ...base, total: e.total, installed: 0, skipped: 0, failed: 0, pruned: 0, errors: [], done: false, cancelled: false };
    case 'item-start':
      return { ...base, current: { index: e.index, modidstr: e.modidstr, filename: e.filename, received: 0, totalBytes: null } };
    case 'item-progress':
      return { ...base, current: { index: e.index, modidstr: e.modidstr, filename: base.current?.filename ?? '', received: e.received, totalBytes: e.total } };
    case 'item-done':
      return e.skipped
        ? { ...base, skipped: base.skipped + 1 }
        : { ...base, installed: base.installed + 1 };
    case 'item-error':
      return { ...base, failed: base.failed + 1, errors: [...base.errors, { modidstr: e.modidstr, error: e.error }] };
    case 'pruned':
      return { ...base, pruned: base.pruned + 1 };
    case 'cancelled':
      return { ...base, cancelled: true, done: true, current: undefined };
    case 'done':
      return { ...base, done: true, current: undefined };
  }
}

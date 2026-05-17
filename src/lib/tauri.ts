import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import type { DepsIndex, IncompatibilityFile, Mod, ModRelease } from '@/types/mod';

export interface ParsedModinfo {
  modid: string;
  name?: string | null;
  version?: string | null;
  side?: string | null;
  deps: Record<string, string>;
  parsedAt: string;
}

export interface ModDetails extends Mod {
  text: string;
  homepageurl?: string | null;
  sourcecodeurl?: string | null;
}

export interface ModsFolderInfo {
  path: string;
  exists: boolean;
  autoDetected: boolean;
}

export interface InstalledMod {
  filename: string;
  size: number;
  modinfo: ParsedModinfo | null;
  error: string | null;
}

export interface InstallItem {
  modidstr: string;
  fileid: number;
  filename: string;
  modversion: string;
}

export interface InstallOptions {
  folder: string;
  items: InstallItem[];
  overwrite: boolean;
  prune: boolean;
}

export interface Profile {
  id: string;
  name: string;
  description: string;
  gameVersion: string | null;
  folder: string | null;
  entries: {
    modidstr: string;
    fileid: number;
    filename: string;
    modversion: string;
    addedAs?: string | null;
    parentModid?: string | null;
    pinned: boolean;
  }[];
  createdAt: string;
  updatedAt: string;
}

export type InstallEvent =
  | { kind: 'start'; total: number }
  | { kind: 'item-start'; index: number; modidstr: string; filename: string }
  | { kind: 'item-progress'; index: number; modidstr: string; received: number; total: number | null }
  | { kind: 'item-done'; index: number; modidstr: string; skipped: boolean }
  | { kind: 'item-error'; index: number; modidstr: string; error: string }
  | { kind: 'pruned'; filename: string }
  | { kind: 'cancelled' }
  | { kind: 'done'; installed: number; skipped: number; failed: number; pruned: number };

export const tauri = {
  searchMods: () => invoke<Mod[]>('search_mods'),
  getModDetails: (modidstr: string) => invoke<ModDetails>('get_mod_details', { modidstr }),
  extractModinfo: (fileid: number) => invoke<ParsedModinfo>('extract_modinfo', { fileid }),
  extractModinfoCached: (fileid: number, releaseid: number) =>
    invoke<ParsedModinfo>('extract_modinfo_cached', { fileid, releaseid }),

  detectModsFolder: () => invoke<ModsFolderInfo>('detect_mods_folder'),
  pickModsFolder: () => invoke<string | null>('pick_mods_folder'),
  openFolder: (path: string) => invoke<void>('open_folder', { path }),

  listInstalled: (folder: string) => invoke<InstalledMod[]>('list_installed_mods', { folder }),
  installModpack: (options: InstallOptions) => invoke<void>('install_modpack', { options }),
  cancelInstall: () => invoke<void>('cancel_install'),
  deleteModFile: (folder: string, filename: string) =>
    invoke<void>('delete_mod_file', { folder, filename }),

  listProfiles: () => invoke<Profile[]>('list_profiles'),
  saveProfile: (profile: Profile) => invoke<Profile>('save_profile', { profile }),
  loadProfile: (id: string) => invoke<Profile>('load_profile', { id }),
  deleteProfile: (id: string) => invoke<void>('delete_profile', { id }),
  getAppDir: () => invoke<string>('get_app_dir'),
};

export function onInstallEvent(handler: (event: InstallEvent) => void): Promise<UnlistenFn> {
  return listen<InstallEvent>('install:event', (e) => handler(e.payload));
}

/**
 * Best-effort conversion of a search-mods Mod (no releases) into a richer mod
 * by fetching details on demand. Mutates the cache via TanStack Query externally.
 */
export function pickLatestRelease(release: ModRelease | null | undefined): ModRelease | null {
  return release ?? null;
}

/* ---------- Built-in incompatibilities (bundled) ---------- */
/* Edit src/data/incompatibilities.json to add community rules. */
import incompatJson from '@/data/incompatibilities.json';

export function bundledIncompatibilities(): IncompatibilityFile {
  return incompatJson as IncompatibilityFile;
}

/* ---------- Helpers for deps resolution ---------- */

/** Builds a DepsIndex (front-end format) from a list of (modidstr, ParsedModinfo). */
export function toDepsIndex(entries: { modidstr: string; releaseid: number; info: ParsedModinfo }[]): DepsIndex {
  const out: DepsIndex = {};
  for (const e of entries) {
    out[e.modidstr.toLowerCase()] = {
      releaseid: e.releaseid,
      modid: e.info.modid,
      deps: e.info.deps,
    };
    if (e.info.modid !== e.modidstr.toLowerCase()) {
      out[e.info.modid] = {
        releaseid: e.releaseid,
        modid: e.info.modid,
        deps: e.info.deps,
      };
    }
  }
  return out;
}

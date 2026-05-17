import type { Mod, ModRelease, IncompatibilityFile, DepsIndex } from '@/types/mod';

/** Build a Mod with sensible defaults. Override with the partial. */
export function makeMod(overrides: Partial<Mod> = {}): Mod {
  const modidstr = overrides.modidstr ?? 'sample';
  const release: ModRelease = {
    releaseid: 1,
    fileid: 100,
    filename: 'Sample_1.0.0.zip',
    modversion: '1.0.0',
    created: '2026-01-01 00:00:00',
    gameTags: ['v1.20.0'],
  };
  return {
    modid: 1,
    assetid: 1,
    modidstr,
    name: 'Sample mod',
    summary: 'A sample mod for tests.',
    author: 'tester',
    side: 'both',
    type: 'mod',
    logo: null,
    tags: ['Utility'],
    downloads: 100,
    follows: 10,
    trendingpoints: 5,
    comments: 0,
    lastreleased: '2026-01-01 00:00:00',
    latest: release,
    releases: [release],
    ...overrides,
  };
}

export function makeRelease(overrides: Partial<ModRelease> = {}): ModRelease {
  return {
    releaseid: 1,
    fileid: 100,
    filename: 'Sample_1.0.0.zip',
    modversion: '1.0.0',
    created: '2026-01-01 00:00:00',
    gameTags: ['v1.20.0'],
    ...overrides,
  };
}

export function makeDepsIndex(entries: Record<string, Record<string, string>>): DepsIndex {
  const out: DepsIndex = {};
  for (const [modidstr, deps] of Object.entries(entries)) {
    out[modidstr.toLowerCase()] = {
      releaseid: 1,
      modid: modidstr.toLowerCase(),
      deps,
    };
  }
  return out;
}

export const emptyIncompat: IncompatibilityFile = { rules: [] };

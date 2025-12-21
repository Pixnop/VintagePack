import type { ModAsset, ModDetails, ModpackMod, Modpack, ModRelease } from '../types/mod';

/**
 * Factory pattern for creating test fixtures
 * Provides consistent, reusable test data
 */

let idCounter = 0;

function generateId(): number {
  return ++idCounter;
}

export function resetIdCounter(): void {
  idCounter = 0;
}

/**
 * Creates a ModAsset for testing
 */
export function createModAsset(overrides: Partial<ModAsset> = {}): ModAsset {
  const id = generateId();
  return {
    assetid: id,
    modidstr: `test-mod-${id}`,
    modid: id,
    fileid: id * 100,
    file: {
      fileid: id * 100,
      mainfile: `testmod-${id}.zip`,
      filename: `testmod-${id}.zip`,
      filesize: 1024,
      downloads: 100,
      tags: [],
      created: '2024-01-01',
    },
    modversion: '1.0.0',
    author: 'Test Author',
    name: `Test Mod ${id}`,
    text: 'A test mod description',
    logofilename: null,
    logofile: null,
    homepageurl: null,
    sourcecodeurl: null,
    trailervideourl: null,
    issuetrackerurl: null,
    wikiurl: null,
    downloads: 1000,
    follows: 50,
    trendingpoints: 10,
    comments: 5,
    side: 'both',
    type: 'mod',
    tags: ['Utility'],
    created: '2024-01-01',
    lastmodified: '2024-01-15',
    lastreleased: '2024-01-15',
    statusid: 1,
    ...overrides,
  };
}

/**
 * Creates a ModRelease for testing
 */
export function createModRelease(overrides: Partial<ModRelease> = {}): ModRelease {
  const id = generateId();
  return {
    releaseid: id,
    mainfile: `testmod-${id}.zip`,
    filename: `testmod-${id}.zip`,
    fileid: id * 100,
    downloads: 100,
    tags: [{ tagid: 1, name: 'v1.20.0', color: '#10B981' }],
    modidstr: `test-mod-${id}`,
    modversion: '1.0.0',
    created: '2024-01-01',
    ...overrides,
  };
}

/**
 * Creates a ModDetails for testing
 */
export function createModDetails(overrides: Partial<ModDetails> = {}): ModDetails {
  const mod = createModAsset(overrides);
  return {
    ...mod,
    releases: [createModRelease({ modidstr: mod.modidstr })],
    screenshots: [],
    changelogs: [],
    ...overrides,
  };
}

/**
 * Creates a ModpackMod for testing
 */
export function createModpackMod(overrides: Partial<ModpackMod> = {}): ModpackMod {
  const id = generateId();
  return {
    modidstr: `test-mod-${id}`,
    name: `Test Mod ${id}`,
    version: '1.0.0',
    fileid: id * 100,
    filename: `testmod-${id}.zip`,
    side: 'both',
    logofile: null,
    ...overrides,
  };
}

/**
 * Creates a Modpack for testing
 */
export function createModpack(overrides: Partial<Modpack> = {}): Modpack {
  return {
    name: 'Test Modpack',
    description: 'A test modpack',
    gameVersion: '1.20.0',
    mods: [createModpackMod()],
    created: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/**
 * Creates multiple ModAssets
 */
export function createModAssets(count: number, overrides: Partial<ModAsset> = {}): ModAsset[] {
  return Array.from({ length: count }, () => createModAsset(overrides));
}

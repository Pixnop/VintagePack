import { describe, expect, it } from 'vitest';
import {
  applyFilters,
  collectAllGameVersions,
  collectAllTags,
  DEFAULT_FILTERS,
  type FilterState,
} from './filters';
import { makeMod, makeRelease } from '@/test/factories';

function withFilters(overrides: Partial<FilterState>): FilterState {
  return { ...DEFAULT_FILTERS, ...overrides };
}

const carryCap = makeMod({
  modid: 1,
  modidstr: 'carrycap',
  name: 'Carry Capacity',
  summary: 'Carry more stuff in your hands.',
  author: 'copygirl',
  side: 'both',
  tags: ['QoL'],
  downloads: 5000,
  follows: 200,
  trendingpoints: 80,
  lastreleased: '2026-02-01 00:00:00',
  latest: makeRelease({ gameTags: ['v1.20.0', 'v1.20.4'] }),
  releases: [makeRelease({ gameTags: ['v1.20.0', 'v1.20.4'] })],
});

const primitiveSurvival = makeMod({
  modid: 2,
  modidstr: 'primitivesurvival',
  name: 'Primitive Survival',
  summary: 'Adds early-game crafting and food.',
  author: 'spear',
  side: 'both',
  tags: ['Survival', 'Crafting'],
  downloads: 12_000,
  follows: 800,
  trendingpoints: 220,
  lastreleased: '2026-04-12 00:00:00',
  latest: makeRelease({ gameTags: ['v1.19.0', 'v1.20.0'] }),
  releases: [makeRelease({ gameTags: ['v1.19.0', 'v1.20.0'] })],
});

const serverMonitor = makeMod({
  modid: 3,
  modidstr: 'servermonitor',
  name: 'Server Monitor',
  summary: 'Stats dashboard for server admins.',
  author: 'admintool',
  side: 'server',
  tags: ['Utility'],
  downloads: 800,
  follows: 30,
  trendingpoints: 10,
  lastreleased: '2026-03-01 00:00:00',
  latest: makeRelease({ gameTags: ['v1.21.0'] }),
  releases: [makeRelease({ gameTags: ['v1.21.0'] })],
});

const mods = [carryCap, primitiveSurvival, serverMonitor];

describe('applyFilters', () => {
  it('returns all mods sorted by trending when no filters are active', () => {
    const result = applyFilters(mods, withFilters({ sort: 'trending' }));
    expect(result.map(m => m.modidstr)).toEqual(['primitivesurvival', 'carrycap', 'servermonitor']);
  });

  it('filters by side', () => {
    const result = applyFilters(mods, withFilters({ side: 'server' }));
    expect(result.map(m => m.modidstr)).toEqual(['servermonitor']);
  });

  it('filters by tag (case-insensitive)', () => {
    const result = applyFilters(mods, withFilters({ tags: ['survival'] }));
    expect(result.map(m => m.modidstr)).toEqual(['primitivesurvival']);
  });

  it('filters by game version (matches major.minor)', () => {
    const result = applyFilters(mods, withFilters({ gameVersion: 'v1.21.0' }));
    expect(result.map(m => m.modidstr)).toEqual(['servermonitor']);
  });

  it('keeps mods that support the game version family', () => {
    const result = applyFilters(mods, withFilters({ gameVersion: 'v1.20.4' }));
    // both carryCap (v1.20.x) and primitiveSurvival (v1.20.0) match
    expect(result.map(m => m.modidstr).sort()).toEqual(['carrycap', 'primitivesurvival']);
  });

  it('sorts by downloads', () => {
    const result = applyFilters(mods, withFilters({ sort: 'downloads' }));
    expect(result.map(m => m.downloads)).toEqual([12_000, 5000, 800]);
  });

  it('sorts by name alphabetically', () => {
    const result = applyFilters(mods, withFilters({ sort: 'name' }));
    expect(result.map(m => m.name)).toEqual(['Carry Capacity', 'Primitive Survival', 'Server Monitor']);
  });

  it('sorts by updated', () => {
    const result = applyFilters(mods, withFilters({ sort: 'updated' }));
    expect(result.map(m => m.modidstr)).toEqual(['primitivesurvival', 'servermonitor', 'carrycap']);
  });

  it('performs fuzzy search across name + modidstr + author + summary', () => {
    const result = applyFilters(mods, withFilters({ query: 'primitive' }));
    expect(result.map(m => m.modidstr)).toEqual(['primitivesurvival']);
  });

  it('returns short-query results unchanged (no fuzzy below 2 chars)', () => {
    const result = applyFilters(mods, withFilters({ query: 'p' }));
    expect(result.length).toBe(mods.length);
  });

  it('combines filters (tag + side)', () => {
    const result = applyFilters(mods, withFilters({ tags: ['utility'], side: 'server' }));
    expect(result.map(m => m.modidstr)).toEqual(['servermonitor']);
  });
});

describe('collectAllTags', () => {
  it('aggregates and ranks tags by frequency', () => {
    const tags = collectAllTags(mods);
    expect(tags.find(t => t.tag === 'Utility')?.count).toBe(1);
    expect(tags.find(t => t.tag === 'Survival')?.count).toBe(1);
    expect(tags.length).toBe(4); // QoL, Survival, Crafting, Utility
  });
});

describe('collectAllGameVersions', () => {
  it('returns unique version tags sorted desc', () => {
    const versions = collectAllGameVersions(mods);
    expect(versions[0]).toBe('v1.21.0');
    expect(versions).toContain('v1.20.4');
    expect(versions).toContain('v1.20.0');
    expect(versions).toContain('v1.19.0');
  });
});

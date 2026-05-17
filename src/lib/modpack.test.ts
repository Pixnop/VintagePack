import { describe, expect, it } from 'vitest';
import {
  diagnoseModpack,
  resolveDependencies,
  type PackEntry,
} from './modpack';
import { emptyIncompat, makeDepsIndex, makeMod, makeRelease } from '@/test/factories';
import type { IncompatibilityFile } from '@/types/mod';

function makeEntry(modidstr: string, overrides: Partial<PackEntry> = {}): PackEntry {
  return {
    modidstr,
    fileid: 1,
    filename: `${modidstr}.zip`,
    modversion: '1.0.0',
    pinned: false,
    addedAs: 'manual',
    ...overrides,
  };
}

describe('resolveDependencies', () => {
  it('returns nothing extra when seed has no deps', () => {
    const seed: PackEntry[] = [makeEntry('lone')];
    const mods = [makeMod({ modidstr: 'lone' })];
    const deps = makeDepsIndex({ lone: {} });
    const { added, missing } = resolveDependencies(seed, mods, deps);
    expect(added).toEqual([]);
    expect(missing).toEqual([]);
  });

  it('adds a direct dependency when present in the catalog', () => {
    const seed: PackEntry[] = [makeEntry('child')];
    const mods = [
      makeMod({ modidstr: 'child' }),
      makeMod({ modidstr: 'parent' }),
    ];
    const deps = makeDepsIndex({ child: { parent: '1.0.0' } });
    const { added, missing } = resolveDependencies(seed, mods, deps);
    expect(missing).toEqual([]);
    expect(added.map(a => a.modidstr)).toEqual(['parent']);
    expect(added[0].addedAs).toBe('dependency');
    expect(added[0].parentModid).toBe('child');
  });

  it('resolves transitive dependencies', () => {
    const seed: PackEntry[] = [makeEntry('a')];
    const mods = [
      makeMod({ modidstr: 'a' }),
      makeMod({ modidstr: 'b' }),
      makeMod({ modidstr: 'c' }),
    ];
    const deps = makeDepsIndex({
      a: { b: '*' },
      b: { c: '*' },
      c: {},
    });
    const { added } = resolveDependencies(seed, mods, deps);
    expect(added.map(a => a.modidstr).sort()).toEqual(['b', 'c']);
  });

  it('reports missing deps not found in the catalog', () => {
    const seed: PackEntry[] = [makeEntry('a')];
    const mods = [makeMod({ modidstr: 'a' })];
    const deps = makeDepsIndex({ a: { 'absent-dep': '2.1.0' } });
    const { added, missing } = resolveDependencies(seed, mods, deps);
    expect(added).toEqual([]);
    expect(missing).toEqual([{ parent: 'a', missing: 'absent-dep', required: '2.1.0' }]);
  });

  it('does not duplicate a dep already in the seed', () => {
    const seed: PackEntry[] = [makeEntry('a'), makeEntry('b')];
    const mods = [makeMod({ modidstr: 'a' }), makeMod({ modidstr: 'b' })];
    const deps = makeDepsIndex({ a: { b: '*' }, b: {} });
    const { added } = resolveDependencies(seed, mods, deps);
    expect(added).toEqual([]);
  });
});

describe('diagnoseModpack', () => {
  const baseMod = makeMod({
    modidstr: 'carrycap',
    releases: [makeRelease({ gameTags: ['v1.20.0'] })],
  });

  it('returns no issues for a clean pack', () => {
    const issues = diagnoseModpack([makeEntry('carrycap')], [baseMod], {}, emptyIncompat, null);
    // 'unparsed-deps' may appear because no deps index was provided.
    // Filter that one out — we're testing absence of real issues.
    expect(issues.filter(i => i.kind !== 'unparsed-deps')).toEqual([]);
  });

  it('reports duplicates', () => {
    const issues = diagnoseModpack(
      [makeEntry('carrycap'), makeEntry('carrycap', { fileid: 2 })],
      [baseMod],
      makeDepsIndex({ carrycap: {} }),
      emptyIncompat,
      null,
    );
    expect(issues.some(i => i.kind === 'duplicate' && i.modidstr === 'carrycap' && i.count === 2)).toBe(true);
  });

  it('reports missing dependencies for entries with deps in cache', () => {
    const issues = diagnoseModpack(
      [makeEntry('a')],
      [makeMod({ modidstr: 'a' })],
      makeDepsIndex({ a: { 'missing-lib': '1.0.0' } }),
      emptyIncompat,
      null,
    );
    expect(issues.some(i =>
      i.kind === 'missing-dep' && i.parent === 'a' && i.missing === 'missing-lib',
    )).toBe(true);
  });

  it('flags unparsed deps when not yet in the deps index', () => {
    const issues = diagnoseModpack(
      [makeEntry('unknown')],
      [makeMod({ modidstr: 'unknown' })],
      {},
      emptyIncompat,
      null,
    );
    expect(issues.some(i => i.kind === 'unparsed-deps' && i.modidstr === 'unknown')).toBe(true);
  });

  it('reports game-version conflicts', () => {
    const onlyOldRelease = makeMod({
      modidstr: 'old',
      releases: [makeRelease({ fileid: 99, gameTags: ['v1.18.0'] })],
      latest: makeRelease({ fileid: 99, gameTags: ['v1.18.0'] }),
    });
    const issues = diagnoseModpack(
      [makeEntry('old', { fileid: 99 })],
      [onlyOldRelease],
      makeDepsIndex({ old: {} }),
      emptyIncompat,
      'v1.20.0',
    );
    expect(issues.some(i =>
      i.kind === 'gameversion-conflict' && i.modidstr === 'old' && i.packVersion === 'v1.20.0',
    )).toBe(true);
  });

  it('respects manual incompatibility rules (block severity)', () => {
    const incompat: IncompatibilityFile = {
      rules: [
        { id: 'a-vs-b', reason: 'They both replace the same recipes.', severity: 'block', mods: ['a', 'b'] },
      ],
    };
    const issues = diagnoseModpack(
      [makeEntry('a'), makeEntry('b')],
      [makeMod({ modidstr: 'a' }), makeMod({ modidstr: 'b' })],
      makeDepsIndex({ a: {}, b: {} }),
      incompat,
      null,
    );
    const found = issues.find(i => i.kind === 'incompat');
    expect(found).toBeDefined();
    if (found?.kind === 'incompat') {
      expect(found.severity).toBe('block');
      expect(found.modids.sort()).toEqual(['a', 'b']);
    }
  });

  it('does not flag incompat when only one side is present', () => {
    const incompat: IncompatibilityFile = {
      rules: [
        { id: 'a-vs-b', reason: '...', severity: 'warn', mods: ['a', 'b'] },
      ],
    };
    const issues = diagnoseModpack(
      [makeEntry('a')],
      [makeMod({ modidstr: 'a' })],
      makeDepsIndex({ a: {} }),
      incompat,
      null,
    );
    expect(issues.some(i => i.kind === 'incompat')).toBe(false);
  });
});

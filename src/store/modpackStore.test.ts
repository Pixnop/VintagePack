import { beforeEach, describe, expect, it } from 'vitest';
import { useModpack } from './modpackStore';
import type { PackEntry } from '@/lib/modpack';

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

describe('modpackStore', () => {
  beforeEach(() => {
    useModpack.getState().clear();
  });

  it('starts empty after clear', () => {
    const s = useModpack.getState();
    expect(s.entries).toEqual([]);
    expect(s.name).toBe('Mon modpack');
    expect(s.description).toBe('');
    expect(s.gameVersion).toBeNull();
  });

  it('has() is case-insensitive', () => {
    useModpack.getState().loadEntries([makeEntry('CarryCap')]);
    expect(useModpack.getState().has('carrycap')).toBe(true);
    expect(useModpack.getState().has('CARRYCAP')).toBe(true);
    expect(useModpack.getState().has('absent')).toBe(false);
  });

  it('remove() takes case-insensitive id', () => {
    useModpack.getState().loadEntries([makeEntry('CarryCap'), makeEntry('terratag')]);
    useModpack.getState().remove('CARRYCAP');
    const ids = useModpack.getState().entries.map(e => e.modidstr);
    expect(ids).toEqual(['terratag']);
  });

  it('pin() flips the pinned flag on the matching entry', () => {
    useModpack.getState().loadEntries([makeEntry('a'), makeEntry('b')]);
    useModpack.getState().pin('a', true);
    const a = useModpack.getState().entries.find(e => e.modidstr === 'a');
    expect(a?.pinned).toBe(true);
    const b = useModpack.getState().entries.find(e => e.modidstr === 'b');
    expect(b?.pinned).toBe(false);
  });

  it('setEntryRelease updates fileid/filename/modversion only on the matching entry', () => {
    useModpack.getState().loadEntries([
      makeEntry('a', { fileid: 10, modversion: '1.0.0' }),
      makeEntry('b', { fileid: 20 }),
    ]);
    useModpack.getState().setEntryRelease('a', { fileid: 99, filename: 'A_2.0.0.zip', modversion: '2.0.0' });
    const a = useModpack.getState().entries.find(e => e.modidstr === 'a');
    const b = useModpack.getState().entries.find(e => e.modidstr === 'b');
    expect(a).toMatchObject({ fileid: 99, filename: 'A_2.0.0.zip', modversion: '2.0.0' });
    expect(b?.fileid).toBe(20);
  });

  it('load() replaces metadata and entries', () => {
    useModpack.getState().load({
      name: 'New Pack',
      description: 'New desc',
      gameVersion: 'v1.21.0',
      entries: [makeEntry('x')],
    });
    const s = useModpack.getState();
    expect(s.name).toBe('New Pack');
    expect(s.description).toBe('New desc');
    expect(s.gameVersion).toBe('v1.21.0');
    expect(s.entries).toHaveLength(1);
  });

  it('clear() resets everything', () => {
    useModpack.getState().load({
      name: 'tmp',
      description: 'tmp',
      gameVersion: 'v1.20.0',
      entries: [makeEntry('a')],
    });
    useModpack.getState().clear();
    const s = useModpack.getState();
    expect(s.entries).toEqual([]);
    expect(s.name).toBe('Mon modpack');
    expect(s.description).toBe('');
    expect(s.gameVersion).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { buildModpackJson } from './export';
import type { PackEntry } from './modpack';

const entries: PackEntry[] = [
  {
    modidstr: 'carrycap',
    fileid: 100,
    filename: 'CarryCap_1.0.0.zip',
    modversion: '1.0.0',
    pinned: false,
    addedAs: 'manual',
  },
  {
    modidstr: 'terratag',
    fileid: 200,
    filename: 'TerraTag_0.4.3.zip',
    modversion: '0.4.3',
    pinned: true,
    addedAs: 'dependency',
    parentModid: 'someother',
  },
];

describe('buildModpackJson', () => {
  it('serialises core metadata + entries', () => {
    const json = buildModpackJson({
      name: 'Vanilla Plus',
      description: 'Light tweaks.',
      gameVersion: 'v1.20.4',
      entries,
    });
    expect(json.schema).toBe('vintagepack/v1');
    expect(json.name).toBe('Vanilla Plus');
    expect(json.description).toBe('Light tweaks.');
    expect(json.gameVersion).toBe('v1.20.4');
    expect(json.mods).toHaveLength(2);
    expect(json.mods[0].modidstr).toBe('carrycap');
    expect(json.mods[0].addedAs).toBe('manual');
    expect(json.mods[1].pinned).toBe(true);
    expect(json.mods[1].parentModid).toBe('someother');
  });

  it('stamps an ISO date', () => {
    const json = buildModpackJson({ name: '', description: '', gameVersion: null, entries: [] });
    expect(json.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('preserves entry order', () => {
    const json = buildModpackJson({ name: '', description: '', gameVersion: null, entries });
    expect(json.mods.map(m => m.modidstr)).toEqual(['carrycap', 'terratag']);
  });
});

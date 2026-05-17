import { describe, expect, it } from 'vitest';
import {
  formatCount,
  formatRelative,
  parseGameVersionTag,
  compareGameVersions,
  highestGameVersion,
  getLogoUrl,
  downloadUrlForFileId,
  modPageUrl,
} from './format';

describe('formatCount', () => {
  it('formats small numbers via French locale', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(42)).toBe('42');
    expect(formatCount(999)).toBe('999');
  });

  it('rounds to one decimal between 1k and 10k', () => {
    expect(formatCount(1000)).toBe('1k');
    expect(formatCount(1234)).toBe('1.2k');
    expect(formatCount(9900)).toBe('9.9k');
  });

  it('drops the decimal between 10k and 1M', () => {
    expect(formatCount(10_000)).toBe('10k');
    expect(formatCount(42_500)).toBe('43k');
    expect(formatCount(999_000)).toBe('999k');
  });

  it('switches to M above 1 million', () => {
    expect(formatCount(1_000_000)).toBe('1M');
    expect(formatCount(2_400_000)).toBe('2.4M');
  });
});

describe('parseGameVersionTag', () => {
  it('parses Vintage Story-style version tags', () => {
    expect(parseGameVersionTag('v1.20.0')).toEqual([1, 20, 0]);
    expect(parseGameVersionTag('1.21.3')).toEqual([1, 21, 3]);
    expect(parseGameVersionTag('v1.19')).toEqual([1, 19, 0]);
  });

  it('accepts pre-release suffix', () => {
    expect(parseGameVersionTag('v1.22.0-pre.1')).toEqual([1, 22, 0]);
    expect(parseGameVersionTag('1.21.0-rc.2')).toEqual([1, 21, 0]);
  });

  it('returns null for non-version strings', () => {
    expect(parseGameVersionTag('Utility')).toBeNull();
    expect(parseGameVersionTag('')).toBeNull();
    expect(parseGameVersionTag('v1')).toBeNull();
  });
});

describe('compareGameVersions', () => {
  it('sorts highest version first', () => {
    const tags = ['v1.20.5', 'v1.21.0', 'v1.19.8', 'v1.20.4'];
    tags.sort(compareGameVersions);
    expect(tags).toEqual(['v1.21.0', 'v1.20.5', 'v1.20.4', 'v1.19.8']);
  });

  it('places unparsable tags after numeric ones', () => {
    const tags = ['v1.20.0', 'beta', 'v1.21.0'];
    tags.sort(compareGameVersions);
    expect(tags[0]).toBe('v1.21.0');
    expect(tags[1]).toBe('v1.20.0');
    expect(tags[2]).toBe('beta');
  });
});

describe('highestGameVersion', () => {
  it('returns the highest semver tag in a list', () => {
    expect(highestGameVersion(['v1.20.0', 'v1.21.3', 'v1.19.8'])).toBe('v1.21.3');
  });

  it('ignores non-version tags', () => {
    expect(highestGameVersion(['stable', 'v1.20.0', 'broken'])).toBe('v1.20.0');
  });

  it('returns null when no version tag is present', () => {
    expect(highestGameVersion(['stable', 'broken'])).toBeNull();
    expect(highestGameVersion([])).toBeNull();
  });
});

describe('formatRelative', () => {
  it('returns em-dash for missing / invalid dates', () => {
    expect(formatRelative(null)).toBe('—');
    expect(formatRelative('not-a-date')).toBe('—');
  });

  it('produces a French relative string for past dates', () => {
    // Picking a date clearly in the past so the locale string contains "il y a"
    const oneYearAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 400).toISOString();
    const out = formatRelative(oneYearAgo);
    expect(out).toMatch(/an|année/);
  });
});

describe('URL helpers', () => {
  it('builds VS ModDB logo URLs', () => {
    expect(getLogoUrl(null)).toBeUndefined();
    expect(getLogoUrl('https://cdn.example/logo.png')).toBe('https://cdn.example/logo.png');
    expect(getLogoUrl('/some/path.png')).toBe('https://mods.vintagestory.at/some/path.png');
    expect(getLogoUrl('some/path.png')).toBe('https://mods.vintagestory.at/some/path.png');
  });

  it('builds direct download URLs', () => {
    expect(downloadUrlForFileId(42)).toBe('https://mods.vintagestory.at/download?fileid=42');
  });

  it('builds mod page URLs with encoded modidstr', () => {
    expect(modPageUrl('carrycap')).toBe('https://mods.vintagestory.at/show/mod/carrycap');
    expect(modPageUrl('with space')).toBe('https://mods.vintagestory.at/show/mod/with%20space');
  });
});

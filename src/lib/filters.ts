import Fuse from 'fuse.js';
import type { Mod, ModSide } from '@/types/mod';
import { compareGameVersions, parseGameVersionTag } from './format';

export type SortBy = 'trending' | 'downloads' | 'follows' | 'updated' | 'name';

export interface FilterState {
  query: string;
  side: ModSide | 'any';
  tags: string[];
  gameVersion: string | null;
  sort: SortBy;
}

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  side: 'any',
  tags: [],
  gameVersion: null,
  sort: 'trending',
};

const SORTERS: Record<SortBy, (a: Mod, b: Mod) => number> = {
  trending: (a, b) => b.trendingpoints - a.trendingpoints,
  downloads: (a, b) => b.downloads - a.downloads,
  follows: (a, b) => b.follows - a.follows,
  updated: (a, b) => new Date(b.lastreleased).getTime() - new Date(a.lastreleased).getTime(),
  name: (a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }),
};

function modSupportsGameVersion(mod: Mod, gv: string): boolean {
  if (!mod.releases.length) return true;
  const target = parseGameVersionTag(gv);
  if (!target) return true;
  for (const r of mod.releases) {
    for (const t of r.gameTags) {
      const p = parseGameVersionTag(t);
      if (!p) continue;
      if (p[0] === target[0] && p[1] === target[1]) return true;
    }
  }
  return false;
}

export function applyFilters(mods: Mod[], filters: FilterState): Mod[] {
  let result = mods;

  if (filters.side !== 'any') {
    result = result.filter(m => m.side === filters.side);
  }
  if (filters.tags.length > 0) {
    const tagSet = new Set(filters.tags.map(t => t.toLowerCase()));
    result = result.filter(m => m.tags.some(t => tagSet.has(t.toLowerCase())));
  }
  if (filters.gameVersion) {
    result = result.filter(m => modSupportsGameVersion(m, filters.gameVersion!));
  }

  const trimmed = filters.query.trim();
  if (trimmed.length >= 2) {
    const fuse = new Fuse(result, {
      keys: [
        { name: 'name', weight: 0.5 },
        { name: 'modidstr', weight: 0.25 },
        { name: 'author', weight: 0.15 },
        { name: 'summary', weight: 0.1 },
      ],
      threshold: 0.4,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
    result = fuse.search(trimmed).map(r => r.item);
  } else {
    result = [...result].sort(SORTERS[filters.sort]);
    return result;
  }

  if (trimmed.length >= 2 && filters.sort !== 'trending') {
    return [...result].sort(SORTERS[filters.sort]);
  }
  return result;
}

export function collectAllTags(mods: Mod[]): { tag: string; count: number }[] {
  const map = new Map<string, number>();
  for (const m of mods) {
    for (const t of m.tags) map.set(t, (map.get(t) ?? 0) + 1);
  }
  return [...map.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
}

export function collectAllGameVersions(mods: Mod[]): string[] {
  const set = new Set<string>();
  for (const m of mods) {
    for (const r of m.releases) {
      for (const t of r.gameTags) {
        if (parseGameVersionTag(t)) set.add(t);
      }
    }
  }
  return [...set].sort(compareGameVersions);
}

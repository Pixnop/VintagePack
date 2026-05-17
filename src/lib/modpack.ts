import type { DepsIndex, IncompatibilityFile, Mod } from '@/types/mod';
import { parseGameVersionTag } from './format';

export interface PackEntry {
  modidstr: string;
  fileid: number;
  filename: string;
  modversion: string;
  pinned: boolean;
  addedAs: 'manual' | 'dependency';
  parentModid?: string;
}

export interface IssueDuplicate {
  kind: 'duplicate';
  modidstr: string;
  count: number;
}
export interface IssueMissingDep {
  kind: 'missing-dep';
  parent: string;
  missing: string;
  required: string;
}
export interface IssueGameVersionConflict {
  kind: 'gameversion-conflict';
  modidstr: string;
  packVersion: string;
}
export interface IssueIncompatibility {
  kind: 'incompat';
  ruleId: string;
  reason: string;
  severity: 'block' | 'warn';
  modids: string[];
}
export interface IssueUnparsedDeps {
  kind: 'unparsed-deps';
  modidstr: string;
}
export type ModpackIssue =
  | IssueDuplicate
  | IssueMissingDep
  | IssueGameVersionConflict
  | IssueIncompatibility
  | IssueUnparsedDeps;

export interface ResolvedDep {
  modidstr: string;
  required: string;
  parent: string;
  resolved: boolean;
}

function lookupModByModidstr(mods: Mod[], modidstr: string): Mod | undefined {
  const id = modidstr.toLowerCase();
  return mods.find(m => m.modidstr.toLowerCase() === id);
}

function lookupModByModid(mods: Mod[], deps: DepsIndex, depModid: string): Mod | undefined {
  const lower = depModid.toLowerCase();
  if (lookupModByModidstr(mods, lower)) return lookupModByModidstr(mods, lower);
  // deps index can map canonical modid -> entry; find the mod whose latest release matched.
  const entry = deps[lower];
  if (!entry) return undefined;
  return mods.find(m => m.latest?.releaseid === entry.releaseid);
}

/** Recursively resolve dependencies, returning the augmented list of entries to add. */
export function resolveDependencies(
  rootEntries: PackEntry[],
  mods: Mod[],
  deps: DepsIndex,
): { added: PackEntry[]; missing: { parent: string; missing: string; required: string }[] } {
  const added: PackEntry[] = [];
  const missing: { parent: string; missing: string; required: string }[] = [];
  const seen = new Set(rootEntries.map(e => e.modidstr.toLowerCase()));
  const queue = [...rootEntries];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const modEntry = deps[current.modidstr.toLowerCase()];
    if (!modEntry) continue;
    for (const [depId, requiredVersion] of Object.entries(modEntry.deps)) {
      if (seen.has(depId)) continue;
      const depMod = lookupModByModid(mods, deps, depId);
      if (!depMod || !depMod.latest) {
        missing.push({ parent: current.modidstr, missing: depId, required: requiredVersion });
        continue;
      }
      const newEntry: PackEntry = {
        modidstr: depMod.modidstr,
        fileid: depMod.latest.fileid,
        filename: depMod.latest.filename,
        modversion: depMod.latest.modversion,
        pinned: false,
        addedAs: 'dependency',
        parentModid: current.modidstr,
      };
      added.push(newEntry);
      seen.add(depMod.modidstr.toLowerCase());
      queue.push(newEntry);
    }
  }
  return { added, missing };
}

export function diagnoseModpack(
  entries: PackEntry[],
  mods: Mod[],
  deps: DepsIndex,
  incompat: IncompatibilityFile,
  packGameVersion: string | null,
): ModpackIssue[] {
  const issues: ModpackIssue[] = [];
  const counts = new Map<string, number>();
  for (const e of entries) {
    const id = e.modidstr.toLowerCase();
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const [id, n] of counts) {
    if (n > 1) issues.push({ kind: 'duplicate', modidstr: id, count: n });
  }

  if (packGameVersion) {
    const target = parseGameVersionTag(packGameVersion);
    if (target) {
      for (const e of entries) {
        const mod = lookupModByModidstr(mods, e.modidstr);
        if (!mod) continue;
        const release = mod.releases.find(r => r.fileid === e.fileid) ?? mod.latest;
        if (!release) continue;
        const supports = release.gameTags.some(t => {
          const p = parseGameVersionTag(t);
          return p && p[0] === target[0] && p[1] === target[1];
        });
        if (!supports) {
          issues.push({ kind: 'gameversion-conflict', modidstr: e.modidstr, packVersion: packGameVersion });
        }
      }
    }
  }

  // Missing/unparsed deps for currently selected mods.
  for (const e of entries) {
    const cached = deps[e.modidstr.toLowerCase()];
    if (!cached) {
      issues.push({ kind: 'unparsed-deps', modidstr: e.modidstr });
      continue;
    }
    for (const [depId, requiredVersion] of Object.entries(cached.deps)) {
      const present = entries.some(x => x.modidstr.toLowerCase() === depId);
      if (present) continue;
      // Try alias via deps index (depId might match a canonical modid).
      const aliasEntry = deps[depId];
      if (aliasEntry) {
        const aliasInPack = entries.some(x => deps[x.modidstr.toLowerCase()]?.modid === aliasEntry.modid);
        if (aliasInPack) continue;
      }
      issues.push({ kind: 'missing-dep', parent: e.modidstr, missing: depId, required: requiredVersion });
    }
  }

  // Manual incompatibility rules.
  const ids = new Set(entries.map(e => e.modidstr.toLowerCase()));
  for (const rule of incompat.rules) {
    const matched = rule.mods.filter(m => ids.has(m.toLowerCase()));
    if (matched.length === rule.mods.length && matched.length >= 2) {
      issues.push({
        kind: 'incompat',
        ruleId: rule.id,
        reason: rule.reason,
        severity: rule.severity,
        modids: matched,
      });
    }
  }

  return issues;
}

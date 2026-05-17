export type ModSide = 'both' | 'client' | 'server';

export interface ModRelease {
  releaseid: number;
  fileid: number;
  filename: string;
  modversion: string;
  created: string;
  gameTags: string[];
}

export interface Mod {
  modid: number;
  assetid: number;
  modidstr: string;
  name: string;
  summary: string;
  author: string;
  side: ModSide;
  type: string;
  logo: string | null;
  tags: string[];
  downloads: number;
  follows: number;
  trendingpoints: number;
  comments: number;
  lastreleased: string;
  latest: ModRelease | null;
  releases: ModRelease[];
}

export interface DepEntry {
  releaseid: number;
  modid: string;
  deps: Record<string, string>;
}

export type DepsIndex = Record<string, DepEntry>;

export interface IncompatibilityRule {
  id: string;
  reason: string;
  severity: 'block' | 'warn';
  mods: string[];
}

export interface IncompatibilityFile {
  rules: IncompatibilityRule[];
}

export interface DataMeta {
  generatedAt: string | null;
  modCount: number;
  releasesParsed: number;
  releasesSkipped: number;
  schemaVersion: number;
}

export interface ApiModDetailsLive {
  text: string;
  homepageurl?: string;
  sourcecodeurl?: string;
  screenshots?: { fileid: number; filename: string; thumbnailfilename: string; created: string }[];
}

// Types pour l'API VSModDB v2

export interface ModAsset {
  assetid: number;
  modidstr: string;
  modid: number;
  fileid: number;
  file: ModFile;
  modversion: string;
  author: string;
  name: string;
  text: string;
  logofilename: string | null;
  logofile: string | null;
  homepageurl: string | null;
  sourcecodeurl: string | null;
  trailervideourl: string | null;
  issuetrackerurl: string | null;
  wikiurl: string | null;
  downloads: number;
  follows: number;
  trendingpoints: number;
  comments: number;
  side: 'both' | 'client' | 'server';
  type: string;
  tags: string[];
  created: string;
  lastmodified: string;
  lastreleased: string | null;
  statusid: number;
}

export interface ModFile {
  fileid: number;
  mainfile: string;
  filename: string;
  filesize: number;
  downloads: number;
  tags: FileTag[];
  created: string;
}

export interface FileTag {
  tagid: number;
  name: string;
  color: string;
}

export interface ModRelease {
  releaseid: number;
  mainfile: string;
  filename: string;
  fileid: number;
  downloads: number;
  tags: FileTag[];
  modidstr: string;
  modversion: string;
  created: string;
}

export interface ModDetails extends ModAsset {
  releases: ModRelease[];
  screenshots: Screenshot[];
  changelogs?: Changelog[];
}

export interface Screenshot {
  fileid: number;
  mainfile: string;
  filename: string;
  thumbnailfilename: string;
  created: string;
}

export interface Changelog {
  modversion: string;
  text: string;
}

export interface ModListResponse {
  mods: ModAsset[];
  totalcount: number;
}

export interface ModpackMod {
  modidstr: string;
  name: string;
  version: string;
  fileid: number;
  filename: string;
  side: 'both' | 'client' | 'server';
  logofile: string | null;
}

export interface Modpack {
  name: string;
  description: string;
  gameVersion: string;
  created: string;
  mods: ModpackMod[];
}

export type SortBy = 'downloads' | 'lastreleased' | 'created' | 'trendingpoints' | 'comments' | 'follows' | 'asset.name';
export type SortOrder = 'desc' | 'asc';
export type ModSide = 'both' | 'client' | 'server';

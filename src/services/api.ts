import type { ModDetails, ModListResponse, SortBy, SortOrder } from '../types/mod';

// Utiliser l'API v1 (pas v2 qui necessite une auth)
// En production sur Vercel, les rewrites proxifient /vsapi vers l'API Vintage Story
// /api est reserve pour les fonctions serverless Vercel
const API_BASE = '/vsapi';
const DOWNLOAD_BASE = '/api/download';

class ApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

function getErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Requete invalide';
    case 401:
    case 403:
      return 'Acces refuse';
    case 404:
      return 'Ressource introuvable';
    case 429:
      return 'Trop de requetes, veuillez patienter';
    case 500:
    case 502:
    case 503:
      return 'Serveur temporairement indisponible';
    default:
      return 'Erreur de connexion';
  }
}

async function fetchApi<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new ApiError(response.status, getErrorMessage(response.status));
  }

  return response.json();
}

export interface SearchParams {
  text?: string;
  tagids?: number[];
  gameversion?: string;
  side?: string;
  sortby?: SortBy;
  sortdirection?: SortOrder;
  page?: number;
  pagesize?: number;
}

// Types pour l'API v1
interface ApiV1ModsResponse {
  statuscode: string;
  mods: ApiV1Mod[];
}

interface ApiV1Mod {
  modid: number;
  assetid: number;
  downloads: number;
  follows: number;
  trendingpoints: number;
  comments: number;
  name: string;
  summary: string;
  modidstrs: string[];
  author: string;
  urlalias: string | null;
  side: 'both' | 'client' | 'server';
  type: string;
  logo: string | null;
  tags: string[];
  lastreleased: string;
}

interface ApiV1ModDetailsResponse {
  statuscode: string;
  mod: ApiV1ModDetails;
}

interface ApiV1ModDetails {
  modid: number;
  assetid: number;
  downloads: number;
  follows: number;
  trendingpoints: number;
  comments: number;
  name: string;
  text: string;
  author: string;
  urlalias: string | null;
  side: 'both' | 'client' | 'server';
  type: string;
  logo: string | null;
  tags: string[];
  releases: ApiV1Release[];
  homepageurl?: string;
  sourcecodeurl?: string;
}

interface ApiV1Release {
  releaseid: number;
  mainfile: string;
  filename: string;
  fileid: number;
  downloads: number;
  tags: { tagid: number; name: string; color: string }[];
  modversion: string;
  created: string;
}

export async function searchMods(params: SearchParams = {}, signal?: AbortSignal): Promise<ModListResponse> {
  const searchParams = new URLSearchParams();

  if (params.text) searchParams.set('text', params.text);
  if (params.tagids?.length) searchParams.set('tagids', params.tagids.join(','));
  if (params.gameversion) searchParams.set('gameversion', params.gameversion);
  // Note: l'API v1 ne filtre pas bien par side, on le fera cote client
  if (params.sortby) searchParams.set('orderby', params.sortby);
  if (params.sortdirection) searchParams.set('orderdirection', params.sortdirection);

  const url = API_BASE + '/mods?' + searchParams.toString();
  const response = await fetchApi<ApiV1ModsResponse>(url, signal);

  // Filtrage cote client par "side" car l'API v1 ne le supporte pas correctement
  let filteredMods = response.mods;
  if (params.side) {
    filteredMods = response.mods.filter(mod => mod.side === params.side);
  }

  // Convertir v1 vers notre format interne
  const allMods = filteredMods.map(mod => ({
    assetid: mod.assetid,
    modidstr: mod.modidstrs[0] || mod.urlalias || String(mod.modid),
    modid: mod.modid,
    fileid: 0,
    file: { fileid: 0, mainfile: '', filename: '', filesize: 0, downloads: 0, tags: [], created: '' },
    modversion: '',
    author: mod.author,
    name: mod.name,
    text: mod.summary,
    logofilename: null,
    logofile: mod.logo,
    homepageurl: null,
    sourcecodeurl: null,
    trailervideourl: null,
    issuetrackerurl: null,
    wikiurl: null,
    downloads: mod.downloads,
    follows: mod.follows,
    trendingpoints: mod.trendingpoints,
    comments: mod.comments,
    side: mod.side,
    type: mod.type,
    tags: mod.tags,
    created: '',
    lastmodified: '',
    lastreleased: mod.lastreleased,
    statusid: 0
  }));

  // Pagination cote client (l'API v1 ne supporte pas la pagination)
  const totalcount = allMods.length;
  const page = params.page || 1;
  const pagesize = params.pagesize || 24;
  const startIndex = (page - 1) * pagesize;
  const endIndex = startIndex + pagesize;
  const paginatedMods = allMods.slice(startIndex, endIndex);

  return {
    mods: paginatedMods,
    totalcount
  };
}

export async function getModDetails(modidstrParam: string, signal?: AbortSignal): Promise<ModDetails> {
  const url = API_BASE + '/mod/' + modidstrParam;
  const response = await fetchApi<ApiV1ModDetailsResponse>(url, signal);
  const mod = response.mod;
  const releases = mod.releases || [];

  return {
    assetid: mod.assetid,
    modidstr: modidstrParam,
    modid: mod.modid,
    fileid: releases[0]?.fileid || 0,
    file: releases[0] ? {
      fileid: releases[0].fileid,
      mainfile: releases[0].mainfile,
      filename: releases[0].filename,
      filesize: 0,
      downloads: releases[0].downloads,
      tags: releases[0].tags || [],
      created: releases[0].created
    } : { fileid: 0, mainfile: '', filename: '', filesize: 0, downloads: 0, tags: [], created: '' },
    modversion: releases[0]?.modversion || '',
    author: mod.author,
    name: mod.name,
    text: mod.text || '',
    logofilename: null,
    logofile: mod.logo,
    homepageurl: mod.homepageurl || null,
    sourcecodeurl: mod.sourcecodeurl || null,
    trailervideourl: null,
    issuetrackerurl: null,
    wikiurl: null,
    downloads: mod.downloads,
    follows: mod.follows,
    trendingpoints: mod.trendingpoints,
    comments: mod.comments,
    side: mod.side,
    type: mod.type,
    tags: mod.tags || [],
    created: '',
    lastmodified: '',
    lastreleased: '',
    statusid: 0,
    releases: releases.map(r => ({
      releaseid: r.releaseid,
      mainfile: r.mainfile,
      filename: r.filename,
      fileid: r.fileid,
      downloads: r.downloads,
      tags: r.tags || [],
      modidstr: modidstrParam,
      modversion: r.modversion,
      created: r.created
    })),
    screenshots: [],
    changelogs: []
  };
}

export async function getGameVersions(): Promise<string[]> {
  // L'API v1 n'a pas d'endpoint gameversions, on retourne une liste statique
  return [
    '1.21.0', '1.20.8', '1.20.7', '1.20.6', '1.20.5', '1.20.4', '1.20.3', '1.20.2', '1.20.1', '1.20.0',
    '1.19.8', '1.19.7', '1.19.6', '1.19.5', '1.19.4', '1.19.3', '1.19.2', '1.19.1', '1.19.0',
    '1.18.15', '1.18.14', '1.18.13', '1.18.12', '1.18.11', '1.18.10', '1.18.9', '1.18.8'
  ];
}

export async function getTags(): Promise<{ tagid: number; name: string; color: string }[]> {
  // Tags statiques basés sur l'API
  return [
    { tagid: 1, name: 'Clothing', color: '#8B5CF6' },
    { tagid: 2, name: 'Cosmetics', color: '#EC4899' },
    { tagid: 3, name: 'Crafting', color: '#F59E0B' },
    { tagid: 4, name: 'Creatures', color: '#10B981' },
    { tagid: 5, name: 'Food', color: '#EF4444' },
    { tagid: 6, name: 'Furniture', color: '#6366F1' },
    { tagid: 7, name: 'Graphics', color: '#3B82F6' },
    { tagid: 8, name: 'Library', color: '#6B7280' },
    { tagid: 9, name: 'Magic', color: '#A855F7' },
    { tagid: 10, name: 'Other', color: '#9CA3AF' },
    { tagid: 11, name: 'QoL', color: '#14B8A6' },
    { tagid: 12, name: 'Simplification', color: '#22C55E' },
    { tagid: 13, name: 'Storage', color: '#84CC16' },
    { tagid: 14, name: 'Technology', color: '#0EA5E9' },
    { tagid: 15, name: 'Tweak', color: '#F97316' },
    { tagid: 16, name: 'Utility', color: '#64748B' },
    { tagid: 17, name: 'Weapons', color: '#DC2626' },
    { tagid: 18, name: 'Worldgen', color: '#059669' }
  ];
}

export function getDownloadUrl(fileid: number): string {
  return DOWNLOAD_BASE + '?fileid=' + fileid;
}

export function getLogoUrl(logofile: string | null): string {
  if (!logofile) return '';
  // Si c'est déjà une URL complète
  if (logofile.startsWith('http')) return logofile;
  return 'https://mods.vintagestory.at/' + logofile;
}

/**
 * Application constants
 * Single source of truth for magic values
 */

// API Configuration
export const API_CONFIG = {
  BASE_URL: '/vsapi',
  DOWNLOAD_URL: '/api/download',
  DIRECT_DOWNLOAD_URL: 'https://mods.vintagestory.at/download',
  LOGO_BASE_URL: 'https://mods.vintagestory.at/',
} as const;

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 24,
  MAX_PAGE_SIZE: 100,
} as const;

// Timeouts
export const TIMEOUTS = {
  TOAST_DURATION_MS: 3000,
  SEARCH_DEBOUNCE_MS: 300,
} as const;

// Storage keys
export const STORAGE_KEYS = {
  MODPACK: 'vintagepack-storage',
  THEME: 'theme',
} as const;

// Side labels for display
export const SIDE_LABELS: Record<string, string> = {
  both: 'Client & Serveur',
  client: 'Client uniquement',
  server: 'Serveur uniquement',
} as const;

// Sort options for display
export const SORT_OPTIONS = [
  { value: 'downloads', label: 'Plus telecharges' },
  { value: 'lastreleased', label: 'Recemment mis a jour' },
  { value: 'created', label: 'Plus recents' },
  { value: 'trendingpoints', label: 'Tendances' },
  { value: 'follows', label: 'Plus suivis' },
  { value: 'asset.name', label: 'Nom (A-Z)' },
] as const;

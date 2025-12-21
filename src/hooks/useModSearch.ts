import { useState, useCallback, useEffect, useRef } from 'react';
import { searchMods } from '../services/api';
import type { ModAsset, SortBy, ModSide } from '../types/mod';

const PAGE_SIZE = 24;

interface UseModSearchOptions {
  debounceMs?: number;
}

interface ModSearchState {
  mods: ModAsset[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  currentPage: number;
  totalPages: number;
}

interface ModFilters {
  searchText: string;
  sortBy: SortBy;
  side: ModSide | '';
  gameVersion: string;
  selectedTags: number[];
}

export function useModSearch(options: UseModSearchOptions = {}) {
  const { debounceMs = 300 } = options;
  const abortControllerRef = useRef<AbortController | null>(null);

  // Search state
  const [state, setState] = useState<ModSearchState>({
    mods: [],
    loading: true,
    error: null,
    totalCount: 0,
    currentPage: 1,
    totalPages: 0
  });

  // Filter state
  const [filters, setFilters] = useState<ModFilters>({
    searchText: '',
    sortBy: 'downloads',
    side: '',
    gameVersion: '',
    selectedTags: []
  });

  const loadMods = useCallback(async (signal?: AbortSignal) => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const result = await searchMods({
        text: filters.searchText || undefined,
        sortby: filters.sortBy,
        side: filters.side || undefined,
        gameversion: filters.gameVersion || undefined,
        tagids: filters.selectedTags.length > 0 ? filters.selectedTags : undefined,
        page: state.currentPage,
        pagesize: PAGE_SIZE
      }, signal);

      setState(prev => ({
        ...prev,
        mods: result.mods,
        totalCount: result.totalcount,
        totalPages: Math.ceil(result.totalcount / PAGE_SIZE),
        loading: false
      }));
    } catch (err) {
      // Ignore aborted requests
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setState(prev => ({
        ...prev,
        error: `Erreur de chargement: ${message}`,
        loading: false
      }));
      console.error(err);
    }
  }, [filters, state.currentPage]);

  // Debounced search with abort controller
  useEffect(() => {
    // Abort previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timeout = setTimeout(() => {
      loadMods(controller.signal);
    }, debounceMs);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [loadMods, debounceMs]);

  // Filter setters - reset page to 1 when filters change
  const setSearchText = (searchText: string) => {
    setFilters(prev => ({ ...prev, searchText }));
    setState(prev => ({ ...prev, currentPage: 1 }));
  };
  const setSortBy = (sortBy: SortBy) => {
    setFilters(prev => ({ ...prev, sortBy }));
    setState(prev => ({ ...prev, currentPage: 1 }));
  };
  const setSide = (side: ModSide | '') => {
    setFilters(prev => ({ ...prev, side }));
    setState(prev => ({ ...prev, currentPage: 1 }));
  };
  const setGameVersion = (gameVersion: string) => {
    setFilters(prev => ({ ...prev, gameVersion }));
    setState(prev => ({ ...prev, currentPage: 1 }));
  };
  const setSelectedTags = (selectedTags: number[]) => {
    setFilters(prev => ({ ...prev, selectedTags }));
    setState(prev => ({ ...prev, currentPage: 1 }));
  };
  const setCurrentPage = (currentPage: number) => setState(prev => ({ ...prev, currentPage }));

  const refresh = useCallback(() => {
    // Abort previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    loadMods(controller.signal);
  }, [loadMods]);

  return {
    // State
    ...state,
    filters,

    // Setters
    setSearchText,
    setSortBy,
    setSide,
    setGameVersion,
    setSelectedTags,
    setCurrentPage,

    // Actions
    refresh
  };
}

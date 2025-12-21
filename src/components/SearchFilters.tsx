import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { SortBy, ModSide } from '../types/mod';

interface Tag {
  tagid: number;
  name: string;
  color: string;
}

interface SearchFiltersProps {
  searchText: string;
  onSearchChange: (text: string) => void;
  sortBy: SortBy;
  onSortChange: (sort: SortBy) => void;
  side: ModSide | '';
  onSideChange: (side: ModSide | '') => void;
  gameVersion: string;
  onGameVersionChange: (version: string) => void;
  gameVersions: string[];
  selectedTags: number[];
  onTagsChange: (tags: number[]) => void;
  availableTags: Tag[];
}

export function SearchFilters({
  searchText,
  onSearchChange,
  sortBy,
  onSortChange,
  side,
  onSideChange,
  gameVersion,
  onGameVersionChange,
  gameVersions,
  selectedTags,
  onTagsChange,
  availableTags
}: SearchFiltersProps) {
  const toggleTag = (tagid: number) => {
    if (selectedTags.includes(tagid)) {
      onTagsChange(selectedTags.filter(t => t !== tagid));
    } else {
      onTagsChange([...selectedTags, tagid]);
    }
  };

  const clearAllFilters = () => {
    onSearchChange('');
    onSideChange('');
    onGameVersionChange('');
    onTagsChange([]);
    onSortChange('downloads');
  };

  const hasActiveFilters = searchText || side || gameVersion || selectedTags.length > 0;

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm space-y-4">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Rechercher des mods..."
          className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-transparent"
        />
        {searchText && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-gray-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Filtres:</span>
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortBy)}
          className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
        >
          <option value="downloads">Plus téléchargés</option>
          <option value="lastreleased">Récemment mis à jour</option>
          <option value="created">Plus récents</option>
          <option value="trendingpoints">Tendances</option>
          <option value="follows">Plus suivis</option>
          <option value="asset.name">Nom (A-Z)</option>
        </select>

        {/* Side filter */}
        <select
          value={side}
          onChange={(e) => onSideChange(e.target.value as ModSide | '')}
          className={`px-3 py-1.5 border rounded-lg text-sm ${
            side
              ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
              : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white'
          }`}
        >
          <option value="">Tous les côtés</option>
          <option value="both">Client & Serveur</option>
          <option value="client">Client uniquement</option>
          <option value="server">Serveur uniquement</option>
        </select>

        {/* Game version */}
        <select
          value={gameVersion}
          onChange={(e) => onGameVersionChange(e.target.value)}
          className={`px-3 py-1.5 border rounded-lg text-sm ${
            gameVersion
              ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
              : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white'
          }`}
        >
          <option value="">Toutes versions</option>
          {(gameVersions || []).map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>

        {/* Clear filters */}
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg flex items-center gap-1"
          >
            <X size={14} />
            Effacer
          </button>
        )}
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <p className="text-xs text-gray-500 dark:text-gray-400">Catégories:</p>
        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const isSelected = selectedTags.includes(tag.tagid);
            return (
              <button
                key={tag.tagid}
                onClick={() => toggleTag(tag.tagid)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  isSelected
                    ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-800 shadow-sm'
                    : 'hover:shadow-sm'
                }`}
                style={{
                  backgroundColor: isSelected ? tag.color : tag.color + '30',
                  color: isSelected ? 'white' : 'rgb(55, 65, 81)',
                  ['--tw-ring-color' as string]: tag.color
                }}
              >
                {tag.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active filters summary */}
      {selectedTags.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500 dark:text-gray-400">Filtres actifs:</span>
          <div className="flex flex-wrap gap-1">
            {selectedTags.map(tagId => {
              const tag = availableTags.find(t => t.tagid === tagId);
              if (!tag) return null;
              return (
                <span
                  key={tagId}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
                  style={{ backgroundColor: tag.color, color: 'white' }}
                >
                  {tag.name}
                  <button
                    onClick={() => toggleTag(tagId)}
                    className="hover:opacity-70"
                    aria-label={`Retirer filtre ${tag.name}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

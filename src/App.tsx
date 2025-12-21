import { useState, lazy, Suspense, useCallback } from 'react';
import { Package, Moon, Sun, Loader2 } from 'lucide-react';
import { ModCard } from './components/ModCard';
import { SearchFilters } from './components/SearchFilters';
import { Pagination } from './components/Pagination';
import { useModpackStore } from './store/modpackStore';
import { useTheme } from './contexts/ThemeContext';
import { useAppData } from './contexts/AppDataContext';
import { useModSearch } from './hooks/useModSearch';
import type { ModAsset } from './types/mod';

// Lazy load des composants lourds
const ModDetailsModal = lazy(() => import('./components/ModDetailsModal').then(m => ({ default: m.ModDetailsModal })));
const ModpackSidebar = lazy(() => import('./components/ModpackSidebar').then(m => ({ default: m.ModpackSidebar })));

function App() {
  const targetGameVersion = useModpackStore((s) => s.gameVersion);
  const { darkMode, toggleDarkMode } = useTheme();
  const { gameVersions, tags } = useAppData();
  const [selectedMod, setSelectedMod] = useState<ModAsset | null>(null);

  const handleSelectMod = useCallback((mod: ModAsset) => {
    setSelectedMod(mod);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedMod(null);
  }, []);

  const {
    mods,
    loading,
    error,
    totalCount,
    currentPage,
    totalPages,
    filters,
    setSearchText,
    setSortBy,
    setSide,
    setGameVersion,
    setSelectedTags,
    setCurrentPage
  } = useModSearch();

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="bg-amber-700 dark:bg-amber-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package size={32} />
            <div>
              <h1 className="text-xl font-bold">VintagePack</h1>
              <p className="text-amber-200 text-sm">Createur de modpacks Vintage Story</p>
            </div>
          </div>

          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg hover:bg-amber-600 dark:hover:bg-amber-800 transition-colors"
            aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
          >
            {darkMode ? <Sun size={24} /> : <Moon size={24} />}
          </button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex">
        {/* Mods grid */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-6xl mx-auto">
            <SearchFilters
              searchText={filters.searchText}
              onSearchChange={setSearchText}
              sortBy={filters.sortBy}
              onSortChange={setSortBy}
              side={filters.side}
              onSideChange={setSide}
              gameVersion={filters.gameVersion}
              onGameVersionChange={setGameVersion}
              gameVersions={gameVersions}
              selectedTags={filters.selectedTags}
              onTagsChange={setSelectedTags}
              availableTags={tags}
            />

            {/* Results count */}
            <div className="mt-4 mb-4 text-sm text-gray-600 dark:text-gray-400">
              {totalCount} mods trouves
            </div>

            {/* Loading state */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="animate-spin text-amber-600" size={48} />
              </div>
            )}

            {/* Error state */}
            {error && (
              <div className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 p-4 rounded-lg">
                {error}
              </div>
            )}

            {/* Mods grid */}
            {!loading && !error && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {mods.map((mod) => (
                    <ModCard
                      key={mod.assetid}
                      mod={mod}
                      onSelect={handleSelectMod}
                    />
                  ))}
                </div>

                {mods.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    Aucun mod trouve pour cette recherche
                  </div>
                )}

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </div>
        </main>

        {/* Sidebar */}
        <Suspense fallback={
          <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex items-center justify-center">
            <Loader2 className="animate-spin text-amber-600" size={32} />
          </div>
        }>
          <ModpackSidebar />
        </Suspense>
      </div>

      {/* Modal */}
      {selectedMod && (
        <Suspense fallback={
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Loader2 className="animate-spin text-white" size={48} />
          </div>
        }>
          <ModDetailsModal
            mod={selectedMod}
            onClose={handleCloseModal}
            targetGameVersion={targetGameVersion}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;

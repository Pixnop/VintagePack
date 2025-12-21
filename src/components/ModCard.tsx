import { memo, useCallback } from 'react';
import { Plus, Check, Download, Users } from 'lucide-react';
import type { ModAsset } from '../types/mod';
import { useModpack } from '../hooks/useModpack';
import { getLogoUrl } from '../services/api';

interface ModCardProps {
  mod: ModAsset;
  onSelect: (mod: ModAsset) => void;
}

export const ModCard = memo(function ModCard({ mod, onSelect }: ModCardProps) {
  const { hasMod, removeMod } = useModpack();
  const isInModpack = hasMod(mod.modidstr);

  const handleToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInModpack) {
      removeMod(mod.modidstr);
    } else {
      onSelect(mod);
    }
  }, [isInModpack, removeMod, mod, onSelect]);

  const handleSelect = useCallback(() => {
    onSelect(mod);
  }, [onSelect, mod]);

  const formatDownloads = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden cursor-pointer transition-all hover:shadow-lg border-2 ${
        isInModpack ? 'border-green-500' : 'border-transparent'
      }`}
      onClick={handleSelect}
    >
      <div className="relative h-32 bg-gray-200 dark:bg-gray-700">
        {mod.logofile ? (
          <img
            src={getLogoUrl(mod.logofile)}
            alt={mod.name}
            width={256}
            height={128}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <span className="text-4xl" role="img" aria-label="Package">📦</span>
          </div>
        )}
        <button
          onClick={handleToggle}
          aria-label={isInModpack ? `Retirer ${mod.name} du modpack` : `Ajouter ${mod.name} au modpack`}
          className={`absolute top-2 right-2 p-2 rounded-full transition-colors ${
            isInModpack
              ? 'bg-green-500 text-white hover:bg-green-600'
              : 'bg-white/90 text-gray-700 hover:bg-white'
          }`}
        >
          {isInModpack ? <Check size={20} /> : <Plus size={20} />}
        </button>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-gray-900 dark:text-white truncate" title={mod.name}>
          {mod.name}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          par {mod.author}
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          v{mod.modversion}
        </p>

        <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Download size={14} />
            {formatDownloads(mod.downloads)}
          </span>
          <span className="flex items-center gap-1">
            <Users size={14} />
            {mod.follows}
          </span>
          <span className={`px-2 py-0.5 rounded text-xs ${
            mod.side === 'both' ? 'bg-blue-100 text-blue-700' :
            mod.side === 'client' ? 'bg-purple-100 text-purple-700' :
            'bg-orange-100 text-orange-700'
          }`}>
            {mod.side}
          </span>
        </div>
      </div>
    </div>
  );
});

import { useEffect, useState, useMemo } from 'react';
import { X, Download, ExternalLink, Plus, Check, Loader2 } from 'lucide-react';
import DOMPurify from 'dompurify';
import type { ModAsset, ModDetails, ModRelease } from '../types/mod';
import { getModDetails, getLogoUrl } from '../services/api';
import { useModpack } from '../hooks/useModpack';

interface ModDetailsModalProps {
  mod: ModAsset;
  onClose: () => void;
  targetGameVersion?: string;
}

// Vérifie si une version est compatible avec la version cible du jeu
function isCompatibleWithVersion(release: ModRelease, targetVersion: string): boolean {
  if (!targetVersion) return true;

  // Les tags contiennent les versions du jeu compatibles (ex: "v1.20.0", "v1.19.x")
  return release.tags.some(tag => {
    const tagName = tag.name.toLowerCase().replace('v', '');
    const target = targetVersion.toLowerCase().replace('v', '');

    // Correspondance exacte
    if (tagName === target) return true;

    // Correspondance avec wildcard (ex: 1.20.x correspond à 1.20.0, 1.20.1, etc.)
    if (tagName.endsWith('.x')) {
      const prefix = tagName.slice(0, -2);
      return target.startsWith(prefix);
    }

    // Le mod supporte une version >= (vérification simplifiée)
    return false;
  });
}

export function ModDetailsModal({ mod, onClose, targetGameVersion }: ModDetailsModalProps) {
  const [details, setDetails] = useState<ModDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOnlyCompatible, setShowOnlyCompatible] = useState(!!targetGameVersion);
  const { hasMod, addMod, removeMod, updateModVersion, mods } = useModpack();

  // Sanitize HTML content to prevent XSS
  const sanitizedDescription = useMemo(() => {
    const rawHtml = details?.text || mod.text || 'Pas de description disponible';
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: ['p', 'br', 'b', 'i', 'strong', 'em', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'code', 'pre', 'blockquote', 'img'],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'class']
    });
  }, [details?.text, mod.text]);

  const isInModpack = hasMod(mod.modidstr);
  const currentModInPack = mods.find(m => m.modidstr === mod.modidstr);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchDetails = async () => {
      try {
        const data = await getModDetails(mod.modidstr, controller.signal);
        if (isMounted) {
          setDetails(data);
          setLoading(false);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError' && isMounted) {
          console.error(err);
          setLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [mod.modidstr]);

  const handleAddMod = (release?: ModRelease) => {
    const r = release || details?.releases[0];
    if (!r) return;

    if (isInModpack) {
      updateModVersion(mod.modidstr, r.modversion, r.fileid, r.filename);
    } else {
      addMod({
        modidstr: mod.modidstr,
        name: mod.name,
        version: r.modversion,
        fileid: r.fileid,
        filename: r.filename,
        side: mod.side,
        logofile: mod.logofile
      });
    }
  };

  const handleRemove = () => {
    removeMod(mod.modidstr);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-xl max-w-5xl w-full max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative h-48 bg-gray-200 dark:bg-gray-700">
          {mod.logofile ? (
            <img
              src={getLogoUrl(mod.logofile)}
              alt={mod.name}
              width={512}
              height={192}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <span className="text-6xl" role="img" aria-label="Package">📦</span>
            </div>
          )}
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 p-2 bg-black/50 rounded-full text-white hover:bg-black/70"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-12rem)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{mod.name}</h2>
              <p className="text-gray-500 dark:text-gray-400">par {mod.author}</p>
            </div>

            <div className="flex gap-2">
              {isInModpack ? (
                <button
                  onClick={handleRemove}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                >
                  <X size={18} />
                  Retirer
                </button>
              ) : (
                <button
                  onClick={() => handleAddMod()}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                >
                  <Plus size={18} />
                  Ajouter
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-6 mt-4 text-sm text-gray-600 dark:text-gray-300">
            <span className="flex items-center gap-1">
              <Download size={16} />
              {mod.downloads.toLocaleString()} téléchargements
            </span>
            <span className={`px-2 py-0.5 rounded ${
              mod.side === 'both' ? 'bg-blue-100 text-blue-700' :
              mod.side === 'client' ? 'bg-purple-100 text-purple-700' :
              'bg-orange-100 text-orange-700'
            }`}>
              {mod.side}
            </span>
          </div>

          {/* Links */}
          <div className="flex gap-4 mt-4">
            {mod.homepageurl && (
              <a
                href={mod.homepageurl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-blue-500 hover:underline text-sm"
              >
                <ExternalLink size={14} />
                Site web
              </a>
            )}
            {mod.sourcecodeurl && (
              <a
                href={mod.sourcecodeurl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-blue-500 hover:underline text-sm"
              >
                <ExternalLink size={14} />
                Code source
              </a>
            )}
          </div>

          {/* Description and Versions - 2 columns */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Description */}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Description</h3>
              {loading ? (
                <div className="flex items-center gap-2 text-gray-500">
                  <Loader2 className="animate-spin" size={16} />
                  Chargement...
                </div>
              ) : (
                <div
                  className="text-gray-600 dark:text-gray-300 prose dark:prose-invert max-w-none text-sm overflow-y-auto max-h-96"
                  dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                />
              )}
            </div>

            {/* Versions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900 dark:text-white">Versions</h3>
                {targetGameVersion && (
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={showOnlyCompatible}
                      onChange={(e) => setShowOnlyCompatible(e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-gray-600 dark:text-gray-400">
                      Compatible {targetGameVersion}
                    </span>
                  </label>
                )}
              </div>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="animate-spin" size={24} />
                </div>
              ) : details?.releases ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {details.releases
                    .filter(release => !showOnlyCompatible || !targetGameVersion || isCompatibleWithVersion(release, targetGameVersion))
                    .map((release) => {
                      const isSelected = currentModInPack?.fileid === release.fileid;
                      const isCompatible = targetGameVersion ? isCompatibleWithVersion(release, targetGameVersion) : true;

                      return (
                        <div
                          key={release.releaseid}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            isSelected
                              ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                              : !isCompatible && targetGameVersion
                                ? 'border-gray-200 dark:border-gray-700 opacity-50'
                                : 'border-gray-200 dark:border-gray-700'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 dark:text-white">
                                v{release.modversion}
                              </span>
                              {isCompatible && targetGameVersion && (
                                <span className="text-xs px-1.5 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400">
                                  ✓ {targetGameVersion}
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400 block truncate">
                              {release.filename}
                            </span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {release.tags.map((tag, index) => (
                                <span
                                  key={`${tag.tagid}-${index}`}
                                  className="text-xs px-1.5 py-0.5 rounded font-medium"
                                  style={{ backgroundColor: tag.color + '30', color: 'rgb(55, 65, 81)' }}
                                >
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                          </div>
                          <button
                            onClick={() => handleAddMod(release)}
                            className={`p-2 rounded-lg transition-colors flex-shrink-0 ml-2 ${
                              isSelected
                                ? 'bg-green-500 text-white'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                            }`}
                          >
                            {isSelected ? <Check size={18} /> : <Plus size={18} />}
                          </button>
                        </div>
                      );
                    })}
                  {details.releases.filter(release => !showOnlyCompatible || !targetGameVersion || isCompatibleWithVersion(release, targetGameVersion)).length === 0 && (
                    <p className="text-gray-500 text-sm py-4 text-center">
                      Aucune version compatible avec {targetGameVersion}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">Aucune version disponible</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

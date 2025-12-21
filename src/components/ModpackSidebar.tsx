import { useState } from 'react';
import { X, Download, Upload, FileJson, Trash2, Package, ExternalLink, Loader2, Archive } from 'lucide-react';
import { useModpackStore } from '../store/modpackStore';
import { getLogoUrl } from '../services/api';
import { useAppData } from '../contexts/AppDataContext';
import { useToast } from '../contexts/ToastContext';
import { useModpackDownload } from '../hooks/useModpackDownload';
import { ConfirmModal } from './ConfirmModal';

type ConfirmAction = 'openLinks' | 'clearMods' | null;

export function ModpackSidebar() {
  const {
    name, setName,
    description, setDescription,
    gameVersion, setGameVersion,
    mods, removeMod, clearMods,
    exportModpack, importModpack
  } = useModpackStore();

  const { gameVersions } = useAppData();
  const { showToast } = useToast();
  const { downloading, progress, downloadZip, downloadScript, openAllLinks, exportJson, importJson } = useModpackDownload();
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  // Filtrer les mods par cote (client/serveur)
  const clientMods = mods.filter(m => m.side === 'client' || m.side === 'both');
  const serverMods = mods.filter(m => m.side === 'server' || m.side === 'both');

  const handleDownloadZip = async (filter: 'all' | 'client' | 'server' = 'all') => {
    const modsToDownload = filter === 'client' ? clientMods
                         : filter === 'server' ? serverMods
                         : mods;

    if (modsToDownload.length === 0) return;

    const suffix = filter === 'all' ? '' : `-${filter}`;
    const failed = await downloadZip(modsToDownload, name, exportModpack, suffix);

    if (failed > 0) {
      showToast(`${failed} mod(s) n'ont pas pu etre telecharges`, 'error');
    } else {
      showToast('Archive telechargee avec succes', 'success');
    }
  };

  const handleExportJson = () => {
    exportJson(exportModpack(), name);
    showToast('Modpack exporte', 'success');
  };

  const handleImportJson = () => {
    importJson(
      (modpack) => {
        importModpack(modpack);
        showToast(`Modpack "${modpack.name}" importe`, 'success');
      },
      (error) => {
        showToast(error, 'error');
      }
    );
  };

  const handleOpenAllLinks = () => {
    if (mods.length === 0) return;
    setConfirmAction('openLinks');
  };

  const handleClearMods = () => {
    if (mods.length === 0) return;
    setConfirmAction('clearMods');
  };

  const handleConfirm = () => {
    if (confirmAction === 'openLinks') {
      openAllLinks(mods);
    } else if (confirmAction === 'clearMods') {
      clearMods();
      showToast('Modpack vide', 'info');
    }
    setConfirmAction(null);
  };

  return (
    <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-4">
          <Package className="text-amber-600" size={24} />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Modpack</h2>
        </div>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom du modpack"
          aria-label="Nom du modpack"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white mb-2"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optionnel)"
          aria-label="Description du modpack"
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none mb-2"
        />

        <div>
          <label htmlFor="game-version" className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
            Version du jeu cible
          </label>
          <select
            id="game-version"
            value={gameVersion}
            onChange={(e) => setGameVersion(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Toutes versions</option>
            {gameVersions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-2">
        {/* Download progress */}
        {downloading && (
          <div className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-lg text-sm">
            <Loader2 className="animate-spin" size={16} />
            {progress.current}/{progress.total}
            {progress.failed > 0 && (
              <span className="text-red-600 dark:text-red-400">({progress.failed} echecs)</span>
            )}
          </div>
        )}

        {/* Download buttons */}
        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => handleDownloadZip('all')}
            disabled={mods.length === 0 || downloading}
            className="flex flex-col items-center justify-center gap-1 px-2 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
            title="Telecharger tous les mods"
          >
            <Archive size={18} />
            <span>Tout ({mods.length})</span>
          </button>
          <button
            onClick={() => handleDownloadZip('client')}
            disabled={clientMods.length === 0 || downloading}
            className="flex flex-col items-center justify-center gap-1 px-2 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
            title="Telecharger les mods client (client + both)"
          >
            <Archive size={18} />
            <span>Client ({clientMods.length})</span>
          </button>
          <button
            onClick={() => handleDownloadZip('server')}
            disabled={serverMods.length === 0 || downloading}
            className="flex flex-col items-center justify-center gap-1 px-2 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
            title="Telecharger les mods serveur (server + both)"
          >
            <Archive size={18} />
            <span>Serveur ({serverMods.length})</span>
          </button>
        </div>

        {/* Alternative download options */}
        <details className="text-xs">
          <summary className="text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">
            Alternatives (si le ZIP ne fonctionne pas)
          </summary>
          <div className="mt-2 space-y-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => downloadScript(mods, name, 'bat')}
                disabled={mods.length === 0}
                className="flex items-center justify-center gap-1 px-2 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
                title="Script Windows (.bat)"
              >
                <Download size={14} />
                Script .bat
              </button>
              <button
                onClick={() => downloadScript(mods, name, 'sh')}
                disabled={mods.length === 0}
                className="flex items-center justify-center gap-1 px-2 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
                title="Script Linux/Mac (.sh)"
              >
                <Download size={14} />
                Script .sh
              </button>
            </div>
            <button
              onClick={handleOpenAllLinks}
              disabled={mods.length === 0}
              className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
            >
              <ExternalLink size={14} />
              Ouvrir les liens
            </button>
          </div>
        </details>

        <div className="flex gap-2">
          <button
            onClick={handleExportJson}
            disabled={mods.length === 0}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            <FileJson size={16} />
            Export
          </button>
          <button
            onClick={handleImportJson}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            <Upload size={16} />
            Import
          </button>
        </div>

        {mods.length > 0 && (
          <button
            onClick={handleClearMods}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
          >
            <Trash2 size={16} />
            Vider le modpack
          </button>
        )}
      </div>

      {/* Mods list */}
      <div className="flex-1 overflow-y-auto p-4">
        {mods.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            <Package size={48} className="mx-auto mb-2 opacity-50" />
            <p>Aucun mod selectionne</p>
            <p className="text-sm mt-1">Cliquez sur + pour ajouter des mods</p>
          </div>
        ) : (
          <div className="space-y-2">
            {mods.map((mod) => (
              <div
                key={mod.modidstr}
                className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg group"
              >
                {mod.logofile ? (
                  <img
                    src={getLogoUrl(mod.logofile)}
                    alt=""
                    className="w-10 h-10 rounded object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded bg-gray-200 dark:bg-gray-600 flex items-center justify-center text-lg">
                    📦
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate text-sm">
                    {mod.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    v{mod.version}
                  </p>
                </div>

                <a
                  href={`https://mods.vintagestory.at/download?fileid=${mod.fileid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 text-gray-400 hover:text-amber-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Telecharger"
                >
                  <Download size={16} />
                </a>
                <button
                  onClick={() => removeMod(mod.modidstr)}
                  className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label={`Retirer ${mod.name}`}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmAction !== null}
        title={confirmAction === 'clearMods' ? 'Vider le modpack' : 'Ouvrir les liens'}
        message={confirmAction === 'clearMods'
          ? 'Cette action est irreversible. Tous les mods seront retires du modpack.'
          : `Ouvrir ${mods.length} liens de telechargement dans de nouveaux onglets ?`}
        confirmText={confirmAction === 'clearMods' ? 'Vider' : 'Ouvrir'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
        variant={confirmAction === 'clearMods' ? 'danger' : 'warning'}
      />
    </div>
  );
}

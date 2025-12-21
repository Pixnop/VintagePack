import { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { ModpackMod, Modpack } from '../types/mod';

// URL pour les telechargements (via fonction serverless Vercel)
const getDownloadUrl = (fileid: number) => `/api/download?fileid=${fileid}`;

// URL directe pour les scripts (l'utilisateur telecharge depuis son navigateur)
const getDirectDownloadUrl = (fileid: number) =>
  `https://mods.vintagestory.at/download?fileid=${fileid}`;

interface DownloadProgress {
  current: number;
  total: number;
  failed: number;
}

interface UseModpackDownloadResult {
  downloading: boolean;
  progress: DownloadProgress;
  downloadZip: (mods: ModpackMod[], modpackName: string, exportModpack: () => Modpack, suffix?: string) => Promise<number>;
  downloadScript: (mods: ModpackMod[], modpackName: string, type: 'sh' | 'bat') => void;
  openAllLinks: (mods: ModpackMod[]) => void;
  exportJson: (modpack: Modpack, name: string) => void;
  importJson: (onImport: (modpack: Modpack) => void, onError?: (error: string) => void) => void;
}

export function useModpackDownload(): UseModpackDownloadResult {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<DownloadProgress>({ current: 0, total: 0, failed: 0 });

  const downloadZip = useCallback(async (
    mods: ModpackMod[],
    modpackName: string,
    exportModpack: () => Modpack,
    suffix = ''
  ): Promise<number> => {
    if (mods.length === 0 || downloading) return 0;

    setDownloading(true);
    setProgress({ current: 0, total: mods.length, failed: 0 });

    const zip = new JSZip();
    const modsFolder = zip.folder('Mods');
    let failed = 0;

    for (let i = 0; i < mods.length; i++) {
      const mod = mods[i];
      setProgress({ current: i + 1, total: mods.length, failed });

      try {
        const response = await fetch(getDownloadUrl(mod.fileid));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const blob = await response.blob();
        modsFolder?.file(mod.filename, blob);
      } catch (error) {
        console.error(`Erreur telechargement ${mod.name}:`, error);
        failed++;
        setProgress(prev => ({ ...prev, failed }));
      }
    }

    // Ajouter le fichier modpack.json
    const modpackJson = exportModpack();
    zip.file('modpack.json', JSON.stringify(modpackJson, null, 2));

    const fileName = `${modpackName.replace(/\s+/g, '-').toLowerCase()}${suffix}-mods.zip`;
    try {
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, fileName);
    } catch (error) {
      console.error('Erreur creation ZIP:', error);
      failed = mods.length; // Consider all failed if ZIP creation fails
    }

    setDownloading(false);
    return failed;
  }, [downloading]);

  const downloadScript = useCallback((mods: ModpackMod[], modpackName: string, type: 'sh' | 'bat') => {
    if (mods.length === 0) return;

    const fileName = `${modpackName.replace(/\s+/g, '-').toLowerCase()}-download.${type}`;

    if (type === 'sh') {
      const lines = [
        '#!/bin/bash',
        '# Script de telechargement du modpack: ' + modpackName,
        '# Genere par VintagePack',
        '',
        'mkdir -p Mods',
        'cd Mods',
        '',
        '# Telechargement des mods...',
      ];

      mods.forEach(mod => {
        const url = getDirectDownloadUrl(mod.fileid);
        lines.push(`echo "Telechargement: ${mod.name}"`);
        lines.push(`curl -L -o "${mod.filename}" "${url}"`);
        lines.push('');
      });

      lines.push(`echo "Termine! ${mods.length} mods telecharges."`);

      const script = lines.join('\n');
      const blob = new Blob([script], { type: 'text/plain' });
      saveAs(blob, fileName);
    } else {
      const lines = [
        '@echo off',
        'REM Script de telechargement du modpack: ' + modpackName,
        'REM Genere par VintagePack',
        '',
        'if not exist Mods mkdir Mods',
        'cd Mods',
        '',
        'REM Telechargement des mods...',
      ];

      mods.forEach(mod => {
        const url = getDirectDownloadUrl(mod.fileid);
        lines.push(`echo Telechargement: ${mod.name}`);
        lines.push(`curl -L -o "${mod.filename}" "${url}"`);
        lines.push('');
      });

      lines.push(`echo Termine! ${mods.length} mods telecharges.`);
      lines.push('pause');

      const script = lines.join('\r\n');
      const blob = new Blob([script], { type: 'text/plain' });
      saveAs(blob, fileName);
    }
  }, []);

  const openAllLinks = useCallback((mods: ModpackMod[]) => {
    if (mods.length === 0) return;

    mods.forEach(mod => {
      window.open(getDirectDownloadUrl(mod.fileid), '_blank');
    });
  }, []);

  const exportJson = useCallback((modpack: Modpack, name: string) => {
    const blob = new Blob([JSON.stringify(modpack, null, 2)], { type: 'application/json' });
    saveAs(blob, `${name.replace(/\s+/g, '-').toLowerCase()}.json`);
  }, []);

  const importJson = useCallback((
    onImport: (modpack: Modpack) => void,
    onError?: (error: string) => void
  ) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const modpack: Modpack = JSON.parse(text);

        // Validate modpack structure
        if (!modpack.name || !Array.isArray(modpack.mods)) {
          throw new Error('Structure invalide');
        }

        onImport(modpack);
      } catch (error) {
        console.error('Erreur import:', error);
        const message = error instanceof SyntaxError
          ? 'Fichier JSON invalide'
          : 'Format de modpack invalide';
        onError?.(message);
      }
    };
    input.click();
  }, []);

  return {
    downloading,
    progress,
    downloadZip,
    downloadScript,
    openAllLinks,
    exportJson,
    importJson
  };
}

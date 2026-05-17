import { saveAs } from 'file-saver';
import type { PackEntry } from './modpack';
import { downloadUrlForFileId } from './format';

export interface ModpackJson {
  schema: 'vintagepack/v1';
  name: string;
  description: string;
  gameVersion: string | null;
  generatedAt: string;
  mods: {
    modidstr: string;
    fileid: number;
    filename: string;
    modversion: string;
    addedAs: 'manual' | 'dependency';
    parentModid?: string;
    pinned: boolean;
  }[];
}

export function buildModpackJson(opts: {
  name: string;
  description: string;
  gameVersion: string | null;
  entries: PackEntry[];
}): ModpackJson {
  return {
    schema: 'vintagepack/v1',
    name: opts.name,
    description: opts.description,
    gameVersion: opts.gameVersion,
    generatedAt: new Date().toISOString(),
    mods: opts.entries.map(e => ({
      modidstr: e.modidstr,
      fileid: e.fileid,
      filename: e.filename,
      modversion: e.modversion,
      addedAs: e.addedAs,
      parentModid: e.parentModid,
      pinned: e.pinned,
    })),
  };
}

export function exportJson(packJson: ModpackJson) {
  const blob = new Blob([JSON.stringify(packJson, null, 2)], { type: 'application/json' });
  saveAs(blob, slug(packJson.name) + '.json');
}

export function exportBatScript(packJson: ModpackJson) {
  const lines = [
    '@echo off',
    'rem VintagePack installer - genere automatiquement',
    `rem Modpack: ${packJson.name}`,
    `rem Generated: ${packJson.generatedAt}`,
    'setlocal',
    'set "MODS_DIR=%APPDATA%\\VintagestoryData\\Mods"',
    'if not exist "%MODS_DIR%" mkdir "%MODS_DIR%"',
    'echo Installation de %~n0 dans "%MODS_DIR%"',
    'where curl >nul 2>nul',
    'if errorlevel 1 (',
    '  echo curl est requis. Installez-le ou utilisez PowerShell.',
    '  exit /b 1',
    ')',
    '',
  ];
  for (const m of packJson.mods) {
    const url = downloadUrlForFileId(m.fileid);
    lines.push(`echo Telechargement: ${m.filename}`);
    lines.push(`curl -L -o "%MODS_DIR%\\${m.filename}" "${url}"`);
  }
  lines.push('echo Termine.');
  lines.push('pause');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/plain' });
  saveAs(blob, 'install-' + slug(packJson.name) + '.bat');
}

export function exportShScript(packJson: ModpackJson) {
  const lines = [
    '#!/usr/bin/env bash',
    '# VintagePack installer - genere automatiquement',
    `# Modpack: ${packJson.name}`,
    `# Generated: ${packJson.generatedAt}`,
    'set -euo pipefail',
    'MODS_DIR="${VINTAGESTORY_MODS:-$HOME/.config/VintagestoryData/Mods}"',
    'mkdir -p "$MODS_DIR"',
    'echo "Installation dans $MODS_DIR"',
    '',
  ];
  for (const m of packJson.mods) {
    const url = downloadUrlForFileId(m.fileid);
    lines.push(`echo "  -> ${m.filename}"`);
    lines.push(`curl -L --fail -o "$MODS_DIR/${m.filename}" "${url}"`);
  }
  lines.push('echo "Termine."');
  const blob = new Blob([lines.join('\n')], { type: 'text/x-shellscript' });
  saveAs(blob, 'install-' + slug(packJson.name) + '.sh');
}

export function exportPs1Script(packJson: ModpackJson) {
  const lines = [
    '# VintagePack installer (PowerShell) - genere automatiquement',
    `# Modpack: ${packJson.name}`,
    `# Generated: ${packJson.generatedAt}`,
    '$ErrorActionPreference = "Stop"',
    '$ModsDir = Join-Path $env:APPDATA "VintagestoryData\\Mods"',
    'New-Item -ItemType Directory -Force -Path $ModsDir | Out-Null',
    'Write-Host "Installation dans $ModsDir"',
    '',
  ];
  for (const m of packJson.mods) {
    const url = downloadUrlForFileId(m.fileid);
    lines.push(`Write-Host "  -> ${m.filename}"`);
    lines.push(`Invoke-WebRequest -Uri "${url}" -OutFile (Join-Path $ModsDir "${m.filename}")`);
  }
  lines.push('Write-Host "Termine."');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/plain' });
  saveAs(blob, 'install-' + slug(packJson.name) + '.ps1');
}

export function exportLinks(packJson: ModpackJson) {
  const lines = packJson.mods.map(m => `${m.modidstr}\t${m.filename}\t${downloadUrlForFileId(m.fileid)}`);
  lines.unshift(`# VintagePack - ${packJson.name}`);
  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  saveAs(blob, 'links-' + slug(packJson.name) + '.txt');
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'modpack';
}

export function importPackJson(file: File): Promise<ModpackJson> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && (parsed.schema === 'vintagepack/v1' || Array.isArray(parsed.mods))) {
          resolve(parsed as ModpackJson);
        } else {
          reject(new Error('Format de modpack invalide'));
        }
      } catch (e) {
        reject(e);
      }
    };
    reader.readAsText(file);
  });
}

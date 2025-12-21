/**
 * Download Service
 *
 * Implements the Strategy Pattern for different download methods:
 * - ZipDownloadStrategy: Downloads all mods and creates a ZIP file
 * - ScriptDownloadStrategy: Generates a shell script for manual download
 * - LinksDownloadStrategy: Opens download links in new tabs
 *
 * This allows easy extension for new download methods without modifying existing code
 * (Open/Closed Principle)
 */

import type { ModpackMod, Modpack } from '../../types/mod';
import { API_CONFIG } from '../../constants';

/**
 * Strategy interface for download operations
 */
export interface DownloadStrategy {
  execute(mods: ModpackMod[], modpackName: string, options?: DownloadOptions): Promise<DownloadResult>;
}

export interface DownloadOptions {
  exportModpack?: () => Modpack;
  suffix?: string;
  scriptType?: 'sh' | 'bat';
}

export interface DownloadResult {
  success: boolean;
  failedCount: number;
  message: string;
}

/**
 * Gets the download URL for a mod file
 */
export function getModDownloadUrl(fileid: number): string {
  return `${API_CONFIG.DOWNLOAD_URL}?fileid=${fileid}`;
}

/**
 * Gets the direct download URL (for scripts that run on user's machine)
 */
export function getDirectDownloadUrl(fileid: number): string {
  return `${API_CONFIG.DIRECT_DOWNLOAD_URL}?fileid=${fileid}`;
}

/**
 * Sanitizes a filename for use in file systems
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-_]/g, '')
    .toLowerCase();
}

/**
 * Strategy for opening download links in new tabs
 */
export class LinksDownloadStrategy implements DownloadStrategy {
  async execute(mods: ModpackMod[]): Promise<DownloadResult> {
    if (mods.length === 0) {
      return { success: false, failedCount: 0, message: 'No mods to download' };
    }

    mods.forEach(mod => {
      window.open(getDirectDownloadUrl(mod.fileid), '_blank');
    });

    return {
      success: true,
      failedCount: 0,
      message: `${mods.length} links opened`,
    };
  }
}

/**
 * Script generation utilities
 */
export function generateBashScript(mods: ModpackMod[], modpackName: string): string {
  const lines = [
    '#!/bin/bash',
    `# Script de telechargement du modpack: ${modpackName}`,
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

  return lines.join('\n');
}

export function generateBatchScript(mods: ModpackMod[], modpackName: string): string {
  const lines = [
    '@echo off',
    `REM Script de telechargement du modpack: ${modpackName}`,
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

  return lines.join('\r\n');
}

import { describe, it, expect } from 'vitest';
import {
  getModDownloadUrl,
  getDirectDownloadUrl,
  sanitizeFilename,
  generateBashScript,
  generateBatchScript,
} from './index';
import { createModpackMod, resetIdCounter } from '../../test/factories';

describe('Download Service', () => {
  beforeEach(() => {
    resetIdCounter();
  });

  describe('getModDownloadUrl', () => {
    it('should return correct download URL', () => {
      const url = getModDownloadUrl(123);
      expect(url).toBe('/api/download?fileid=123');
    });
  });

  describe('getDirectDownloadUrl', () => {
    it('should return correct direct download URL', () => {
      const url = getDirectDownloadUrl(123);
      expect(url).toBe('https://mods.vintagestory.at/download?fileid=123');
    });
  });

  describe('sanitizeFilename', () => {
    it('should replace spaces with dashes', () => {
      expect(sanitizeFilename('My Mod Pack')).toBe('my-mod-pack');
    });

    it('should remove special characters', () => {
      expect(sanitizeFilename('Test!@#$%Pack')).toBe('testpack');
    });

    it('should convert to lowercase', () => {
      expect(sanitizeFilename('TestPack')).toBe('testpack');
    });

    it('should keep valid characters', () => {
      expect(sanitizeFilename('test-pack_123')).toBe('test-pack_123');
    });
  });

  describe('generateBashScript', () => {
    it('should generate valid bash script', () => {
      const mods = [
        createModpackMod({ name: 'Mod 1', fileid: 100, filename: 'mod1.zip' }),
        createModpackMod({ name: 'Mod 2', fileid: 200, filename: 'mod2.zip' }),
      ];

      const script = generateBashScript(mods, 'Test Pack');

      expect(script).toContain('#!/bin/bash');
      expect(script).toContain('Test Pack');
      expect(script).toContain('mkdir -p Mods');
      expect(script).toContain('curl -L -o "mod1.zip"');
      expect(script).toContain('curl -L -o "mod2.zip"');
      expect(script).toContain('fileid=100');
      expect(script).toContain('fileid=200');
    });

    it('should include mod count in completion message', () => {
      const mods = [createModpackMod()];
      const script = generateBashScript(mods, 'Test');

      expect(script).toContain('1 mods telecharges');
    });
  });

  describe('generateBatchScript', () => {
    it('should generate valid batch script', () => {
      const mods = [
        createModpackMod({ name: 'Mod 1', fileid: 100, filename: 'mod1.zip' }),
      ];

      const script = generateBatchScript(mods, 'Test Pack');

      expect(script).toContain('@echo off');
      expect(script).toContain('REM');
      expect(script).toContain('Test Pack');
      expect(script).toContain('if not exist Mods mkdir Mods');
      expect(script).toContain('curl -L -o "mod1.zip"');
      expect(script).toContain('pause');
    });

    it('should use CRLF line endings', () => {
      const mods = [createModpackMod()];
      const script = generateBatchScript(mods, 'Test');

      expect(script).toContain('\r\n');
    });
  });
});

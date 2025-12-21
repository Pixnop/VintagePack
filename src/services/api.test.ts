import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { searchMods, getModDetails, getGameVersions, getTags, getDownloadUrl, getLogoUrl } from './api';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('API Service', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('searchMods', () => {
    it('should fetch mods from API', async () => {
      const mockResponse = {
        statuscode: 'ok',
        mods: [
          {
            modid: 1,
            assetid: 1,
            downloads: 1000,
            follows: 50,
            trendingpoints: 10,
            comments: 5,
            name: 'Test Mod',
            summary: 'A test mod',
            modidstrs: ['test-mod'],
            author: 'Test Author',
            urlalias: null,
            side: 'both',
            type: 'mod',
            logo: null,
            tags: ['Utility'],
            lastreleased: '2024-01-01',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await searchMods({ text: 'test' });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/vsapi/mods?'),
        expect.any(Object)
      );
      expect(result.mods).toHaveLength(1);
      expect(result.mods[0].name).toBe('Test Mod');
    });

    it('should filter mods by side', async () => {
      const mockResponse = {
        statuscode: 'ok',
        mods: [
          { modid: 1, modidstrs: ['mod1'], side: 'client', name: 'Client Mod', author: 'A', downloads: 100, follows: 10, trendingpoints: 5, comments: 1, summary: '', urlalias: null, type: 'mod', logo: null, tags: [], lastreleased: '' },
          { modid: 2, modidstrs: ['mod2'], side: 'server', name: 'Server Mod', author: 'A', downloads: 100, follows: 10, trendingpoints: 5, comments: 1, summary: '', urlalias: null, type: 'mod', logo: null, tags: [], lastreleased: '' },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await searchMods({ side: 'client' });

      expect(result.mods).toHaveLength(1);
      expect(result.mods[0].side).toBe('client');
    });

    it('should handle pagination', async () => {
      const mods = Array.from({ length: 50 }, (_, i) => ({
        modid: i,
        modidstrs: [`mod-${i}`],
        side: 'both',
        name: `Mod ${i}`,
        author: 'A',
        downloads: 100,
        follows: 10,
        trendingpoints: 5,
        comments: 1,
        summary: '',
        urlalias: null,
        type: 'mod',
        logo: null,
        tags: [],
        lastreleased: '',
      }));

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ statuscode: 'ok', mods }),
      });

      const result = await searchMods({ page: 2, pagesize: 10 });

      expect(result.mods).toHaveLength(10);
      expect(result.totalcount).toBe(50);
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      await expect(searchMods()).rejects.toThrow();
    });

    it('should support abort signal', async () => {
      const controller = new AbortController();
      controller.abort();

      mockFetch.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));

      await expect(searchMods({}, controller.signal)).rejects.toThrow('Aborted');
    });
  });

  describe('getModDetails', () => {
    it('should fetch mod details', async () => {
      const mockResponse = {
        statuscode: 'ok',
        mod: {
          modid: 1,
          assetid: 1,
          downloads: 1000,
          follows: 50,
          trendingpoints: 10,
          comments: 5,
          name: 'Test Mod',
          text: '<p>Description</p>',
          author: 'Test Author',
          urlalias: null,
          side: 'both',
          type: 'mod',
          logo: null,
          tags: ['Utility'],
          releases: [
            {
              releaseid: 1,
              mainfile: 'test.zip',
              filename: 'test.zip',
              fileid: 100,
              downloads: 500,
              tags: [{ tagid: 1, name: 'v1.20.0', color: '#10B981' }],
              modversion: '1.0.0',
              created: '2024-01-01',
            },
          ],
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await getModDetails('test-mod');

      expect(mockFetch).toHaveBeenCalledWith(
        '/vsapi/mod/test-mod',
        expect.any(Object)
      );
      expect(result.name).toBe('Test Mod');
      expect(result.releases).toHaveLength(1);
    });
  });

  describe('getGameVersions', () => {
    it('should return static game versions', async () => {
      const versions = await getGameVersions();

      expect(versions).toBeInstanceOf(Array);
      expect(versions.length).toBeGreaterThan(0);
      expect(versions).toContain('1.20.0');
    });
  });

  describe('getTags', () => {
    it('should return static tags', async () => {
      const tags = await getTags();

      expect(tags).toBeInstanceOf(Array);
      expect(tags.length).toBeGreaterThan(0);
      expect(tags[0]).toHaveProperty('tagid');
      expect(tags[0]).toHaveProperty('name');
      expect(tags[0]).toHaveProperty('color');
    });
  });

  describe('getDownloadUrl', () => {
    it('should return correct download URL', () => {
      const url = getDownloadUrl(123);
      expect(url).toBe('/api/download?fileid=123');
    });
  });

  describe('getLogoUrl', () => {
    it('should return empty string for null', () => {
      expect(getLogoUrl(null)).toBe('');
    });

    it('should return full URL for relative path', () => {
      expect(getLogoUrl('assets/logo.png')).toBe('https://mods.vintagestory.at/assets/logo.png');
    });

    it('should return URL as-is if already absolute', () => {
      expect(getLogoUrl('https://example.com/logo.png')).toBe('https://example.com/logo.png');
    });
  });
});

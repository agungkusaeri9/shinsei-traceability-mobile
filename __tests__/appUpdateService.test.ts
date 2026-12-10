import {
  checkForAppUpdate,
  compareVersions,
  formatApkSize,
  isUpdateAvailable,
  normalizeVersion,
} from '../src/services/appUpdateService';

describe('appUpdateService', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe('normalizeVersion', () => {
    it('strips leading v/V, whitespace, and build metadata', () => {
      expect(normalizeVersion('v2.1.0')).toBe('2.1.0');
      expect(normalizeVersion(' V1.4.1 ')).toBe('1.4.1');
      expect(normalizeVersion('v2.1.0+12')).toBe('2.1.0');
    });
  });

  describe('compareVersions', () => {
    it('compares major, minor, and patch numbers numerically', () => {
      expect(compareVersions('1.4.1', 'v2.1.0')).toBe(-1);
      expect(compareVersions('1.4.9', 'v1.4.10')).toBe(-1);
      expect(compareVersions('2.1.0', 'v2.1.0')).toBe(0);
      expect(compareVersions('2.2.0', 'v2.1.0')).toBe(1);
      expect(compareVersions('1.4', 'v1.4.0')).toBe(0);
    });

    it('treats prerelease versions as lower than stable releases', () => {
      expect(compareVersions('2.1.0-beta.1', 'v2.1.0')).toBe(-1);
      expect(compareVersions('2.1.0', 'v2.1.0-beta.1')).toBe(1);
      expect(compareVersions('2.1.0-beta.1', 'v2.1.0-beta.2')).toBe(-1);
    });
  });

  describe('isUpdateAvailable', () => {
    it('returns true only when current version is smaller than release tag', () => {
      expect(isUpdateAvailable('1.4.1', 'v2.1.0')).toBe(true);
      expect(isUpdateAvailable('2.1.0', 'v2.1.0')).toBe(false);
      expect(isUpdateAvailable('2.1.1', 'v2.1.0')).toBe(false);
      expect(isUpdateAvailable('2.1.0', '')).toBe(false);
    });
  });

  describe('formatApkSize', () => {
    it('formats byte size into MB', () => {
      expect(formatApkSize(null)).toBe('');
      expect(formatApkSize(0)).toBe('');
      expect(formatApkSize(45 * 1024 * 1024)).toBe('45.0 MB');
    });
  });

  describe('checkForAppUpdate', () => {
    it('returns hasUpdate=true and APK asset when latest release is newer', async () => {
      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          tag_name: 'v2.2.0',
          name: 'Release v2.2.0',
          body: '- Added auto updater',
          html_url:
            'https://github.com/agungkusaeri9/shinsei-traceability-mobile/releases/tag/v2.2.0',
          published_at: '2026-12-10T03:00:00Z',
          assets: [
            {
              name: 'version.json',
              browser_download_url: 'https://example.com/version.json',
              size: 150,
            },
            {
              name: 'shinsei-traceability-v2.2.0.apk',
              browser_download_url:
                'https://example.com/shinsei-traceability-v2.2.0.apk',
              size: 44040192,
            },
          ],
        }),
      }) as unknown as typeof fetch;

      const result = await checkForAppUpdate('2.1.0');

      expect(result.hasUpdate).toBe(true);
      expect(result.currentVersion).toBe('2.1.0');
      expect(result.latestVersion).toBe('2.2.0');
      expect(result.latestTag).toBe('v2.2.0');
      expect(result.apkFileName).toBe('shinsei-traceability-v2.2.0.apk');
      expect(result.apkDownloadUrl).toBe(
        'https://example.com/shinsei-traceability-v2.2.0.apk',
      );
      expect(result.apkSizeBytes).toBe(44040192);
    });

    it('returns hasUpdate=false when current version matches latest release', async () => {
      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          tag_name: 'v2.1.0',
          assets: [],
        }),
      }) as unknown as typeof fetch;

      const result = await checkForAppUpdate('2.1.0');
      expect(result.hasUpdate).toBe(false);
      expect(result.apkDownloadUrl).toBeNull();
    });

    it('throws friendly error on 404 and rate limit', async () => {
      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
      }) as unknown as typeof fetch;
      await expect(checkForAppUpdate('2.1.0')).rejects.toThrow(
        'Belum ada release yang tersedia di GitHub.',
      );

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 403,
      }) as unknown as typeof fetch;
      await expect(checkForAppUpdate('2.1.0')).rejects.toThrow(
        'Batas akses GitHub API tercapai',
      );
    });
  });
});

import axios from 'axios';
import {
  checkForAppUpdate,
  compareVersions,
  fetchReleaseHistory,
  formatApkSize,
  isUpdateAvailable,
  normalizeVersion,
  testOtaConnectionService,
} from '../src/services/appUpdateService';
import { getOtaBaseUrl } from '../src/utils/otaUrl';

jest.mock('axios');
jest.mock('../src/utils/otaUrl', () => ({
  getOtaBaseUrl: jest.fn(),
  setOtaBaseUrl: jest.fn(),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedGetOtaBaseUrl = getOtaBaseUrl as jest.MockedFunction<
  typeof getOtaBaseUrl
>;

describe('appUpdateService', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
    jest.clearAllMocks();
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

  describe('testOtaConnectionService', () => {
    it('pings /ping on OTA server and reports release count', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: {
          status: true,
          message: 'pong',
          total_releases: 7,
          latest: { tag_name: 'v1.4.10' },
        },
      });

      const result = await testOtaConnectionService('192.168.1.50:5050');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://192.168.1.50:5050/ping',
        expect.any(Object),
      );
      expect(result.success).toBe(true);
      expect(result.message).toContain('7 rilis');
      expect(result.message).toContain('v1.4.10');
    });
  });

  describe('checkForAppUpdate', () => {
    it('throws helpful error when OTA Base URL is not configured', async () => {
      mockedGetOtaBaseUrl.mockResolvedValueOnce('');

      await expect(checkForAppUpdate('1.4.10')).rejects.toThrow(
        'Base URL server OTA belum diatur',
      );
    });

    it('queries /api/check-update on OTA server and builds APK download URL from download_path', async () => {
      mockedGetOtaBaseUrl.mockResolvedValueOnce('http://192.168.1.50:8090');

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          has_update: true,
          current_version: '1.4.10',
          latest_version: '1.5.0',
          tag_name: 'v1.5.0',
          name: 'Release v1.5.0',
          notes: '- Added OTA server support',
          published_at: '2026-12-17T03:00:00Z',
          apk_file: 'shinsei-traceability-v1.5.0.apk',
          apk_size: 28186214,
          download_path: '/releases/v1.5.0/shinsei-traceability-v1.5.0.apk',
          download_url:
            'http://192.168.1.50:8090/releases/v1.5.0/shinsei-traceability-v1.5.0.apk',
        }),
      }) as unknown as typeof fetch;

      const result = await checkForAppUpdate('1.4.10');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        'http://192.168.1.50:8090/api/check-update?version=1.4.10',
        expect.any(Object),
      );
      expect(result.hasUpdate).toBe(true);
      expect(result.currentVersion).toBe('1.4.10');
      expect(result.latestVersion).toBe('1.5.0');
      expect(result.latestTag).toBe('v1.5.0');
      expect(result.apkFileName).toBe('shinsei-traceability-v1.5.0.apk');
      expect(result.apkDownloadUrl).toBe(
        'http://192.168.1.50:8090/releases/v1.5.0/shinsei-traceability-v1.5.0.apk',
      );
      expect(result.apkSizeBytes).toBe(28186214);
    });

    it('returns hasUpdate=false when OTA server reports up-to-date', async () => {
      mockedGetOtaBaseUrl.mockResolvedValueOnce('http://192.168.1.50:8090');

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          has_update: false,
          current_version: '1.5.0',
          latest_version: '1.5.0',
          tag_name: 'v1.5.0',
        }),
      }) as unknown as typeof fetch;

      const result = await checkForAppUpdate('1.5.0');
      expect(result.hasUpdate).toBe(false);
      expect(result.apkDownloadUrl).toBeNull();
    });

    it('throws friendly error when OTA server returns 404 or 500', async () => {
      mockedGetOtaBaseUrl.mockResolvedValue('http://192.168.1.50:8090');

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
      }) as unknown as typeof fetch;
      await expect(checkForAppUpdate('1.4.10')).rejects.toThrow(
        'Endpoint cek pembaruan tidak ditemukan di server OTA (404).',
      );

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
      }) as unknown as typeof fetch;
      await expect(checkForAppUpdate('1.4.10')).rejects.toThrow(
        'Gagal mengecek pembaruan dari server OTA (HTTP 500).',
      );
    });
  });

  describe('fetchReleaseHistory', () => {
    it('loads /api/releases from OTA server and flags latest/current/newer versions', async () => {
      mockedGetOtaBaseUrl.mockResolvedValueOnce('http://192.168.1.50:5050');

      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          total: 2,
          releases: [
            {
              version: '1.5.0',
              tag_name: 'v1.5.0',
              name: 'Release v1.5.0',
              notes: 'Fitur OTA',
              published_at: '2026-12-17T02:00:00Z',
              apk_file: 'app-v1.5.0.apk',
              apk_size: 28000000,
              download_url: '/releases/v1.5.0/app-v1.5.0.apk',
            },
            {
              version: '1.4.10',
              tag_name: 'v1.4.10',
              name: 'Release v1.4.10',
              notes: 'Versi awal',
              published_at: '2026-12-16T02:00:00Z',
              apk_file: 'app-v1.4.10.apk',
              apk_size: 27000000,
              download_url: '/releases/v1.4.10/app-v1.4.10.apk',
            },
          ],
        }),
      }) as unknown as typeof fetch;

      const items = await fetchReleaseHistory('1.4.10');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        'http://192.168.1.50:5050/api/releases',
        expect.any(Object),
      );
      expect(items).toHaveLength(2);
      expect(items[0]).toMatchObject({
        tagName: 'v1.5.0',
        isLatest: true,
        isCurrent: false,
        isNewer: true,
        apkDownloadUrl: 'http://192.168.1.50:5050/releases/v1.5.0/app-v1.5.0.apk',
      });
      expect(items[1]).toMatchObject({
        tagName: 'v1.4.10',
        isLatest: false,
        isCurrent: true,
        isNewer: false,
      });
    });
  });
});

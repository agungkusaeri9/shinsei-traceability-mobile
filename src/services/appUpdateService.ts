import axios from 'axios';
import { APP_VERSION } from '../config/appVersion';
import type { PingResult } from '../types';
import { formatUrl } from '../utils/baseUrl';
import { getOtaBaseUrl } from '../utils/otaUrl';

type OtaHealthResponse = {
  repo?: string;
  total_releases?: number;
  latest?: {
    tag_name?: string;
    version?: string;
  };
};

type OtaCheckUpdateResponse = {
  has_update?: boolean;
  current_version?: string;
  latest_version?: string;
  tag_name?: string;
  name?: string;
  notes?: string;
  published_at?: string;
  apk_file?: string;
  apk_size?: number;
  apk_sha256?: string;
  download_path?: string;
  download_url?: string;
  message?: string;
};

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  latestTag: string;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string | null;
  apkDownloadUrl: string | null;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  releaseUrl: string;
}

type OtaReleaseItemRaw = {
  version?: string;
  tag_name?: string;
  name?: string;
  notes?: string;
  published_at?: string;
  prerelease?: boolean;
  apk_file?: string;
  apk_size?: number;
  download_url?: string;
};

type OtaReleasesListResponse = {
  total?: number;
  releases?: OtaReleaseItemRaw[];
};

export interface ReleaseHistoryItem {
  version: string;
  tagName: string;
  name: string;
  notes: string;
  publishedAt: string | null;
  prerelease: boolean;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  apkDownloadUrl: string | null;
  isLatest: boolean;
  isCurrent: boolean;
  isNewer: boolean;
}

export function normalizeVersion(rawVersion: string): string {
  return rawVersion.trim().replace(/^[vV]/, '').split('+')[0];
}

function parseVersionParts(rawVersion: string): {
  core: number[];
  prerelease: string[];
} {
  const normalized = normalizeVersion(rawVersion);
  const [coreRaw, preRaw] = normalized.split('-', 2);

  const core = coreRaw
    .split('.')
    .map(segment => {
      const parsed = parseInt(segment, 10);
      return Number.isNaN(parsed) ? 0 : parsed;
    });

  const prerelease = preRaw
    ? preRaw
        .split('.')
        .map(s => s.trim())
        .filter(Boolean)
    : [];

  return { core, prerelease };
}

function comparePrerelease(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  if (a.length === 0) return 1;
  if (b.length === 0) return -1;

  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (i >= a.length) return -1;
    if (i >= b.length) return 1;

    const partA = a[i];
    const partB = b[i];
    const isNumA = /^\d+$/.test(partA);
    const isNumB = /^\d+$/.test(partB);

    if (isNumA && isNumB) {
      const diff = parseInt(partA, 10) - parseInt(partB, 10);
      if (diff !== 0) return diff > 0 ? 1 : -1;
    } else if (isNumA !== isNumB) {
      // Numeric identifiers always have lower precedence than non-numeric
      return isNumA ? -1 : 1;
    } else if (partA !== partB) {
      return partA > partB ? 1 : -1;
    }
  }

  return 0;
}

export function compareVersions(versionA: string, versionB: string): number {
  const parsedA = parseVersionParts(versionA);
  const parsedB = parseVersionParts(versionB);

  const maxCoreLen = Math.max(parsedA.core.length, parsedB.core.length);
  for (let i = 0; i < maxCoreLen; i += 1) {
    const numA = parsedA.core[i] ?? 0;
    const numB = parsedB.core[i] ?? 0;
    if (numA !== numB) {
      return numA > numB ? 1 : -1;
    }
  }

  return comparePrerelease(parsedA.prerelease, parsedB.prerelease);
}

export function isUpdateAvailable(
  currentVersion: string,
  releaseTag: string,
): boolean {
  if (!releaseTag || !normalizeVersion(releaseTag)) {
    return false;
  }
  return compareVersions(currentVersion, releaseTag) < 0;
}

export function formatApkSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) {
    return '';
  }
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes.toFixed(1)} MB`;
}

export async function testOtaConnectionService(rawUrl: string): Promise<PingResult> {
  const formattedUrl = formatUrl(rawUrl);
  if (!formattedUrl) {
    return { success: false, message: 'Format Base URL OTA tidak valid' };
  }

  try {
    const response = await axios.get<OtaHealthResponse>(
      `${formattedUrl}/ping`,
      {
        timeout: 7000,
        headers: {
          'Cache-Control': 'no-cache',
          Accept: 'application/json',
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      const total = response.data?.total_releases;
      const latestTag = response.data?.latest?.tag_name;
      if (typeof total === 'number') {
        const latestInfo = latestTag ? `, terbaru ${latestTag}` : '';
        return {
          success: true,
          message: `Server OTA terhubung (${total} rilis${latestInfo})`,
        };
      }
      return { success: true, message: 'Server OTA merespon (200 OK)' };
    }

    return {
      success: false,
      message: `Server OTA merespon status ${response.status}`,
    };
  } catch (error: any) {
    let errorMsg = error?.message || 'Gagal terhubung ke server OTA';
    if (error?.code === 'ECONNABORTED') {
      errorMsg = 'Timeout: Server OTA tidak merespon dalam 7 detik';
    } else if (error?.response?.status) {
      errorMsg = `HTTP Error ${error.response.status}`;
    } else if (error?.message?.includes('Network Error')) {
      errorMsg = 'Network Error: Cek koneksi Wi-Fi / alamat server OTA';
    }
    return { success: false, message: errorMsg };
  }
}

function buildApkDownloadUrl(
  otaBaseUrl: string,
  downloadPath?: string,
  downloadUrl?: string,
): string | null {
  const cleanPath = (downloadPath ?? '').trim();
  if (cleanPath) {
    const normalizedPath = cleanPath.startsWith('/')
      ? cleanPath
      : `/${cleanPath}`;
    return `${otaBaseUrl}${normalizedPath}`;
  }

  const cleanUrl = (downloadUrl ?? '').trim();
  return cleanUrl || null;
}

async function resolveOtaBaseUrl(explicitOtaBaseUrl?: string): Promise<string> {
  const otaBaseUrl = explicitOtaBaseUrl
    ? formatUrl(explicitOtaBaseUrl)
    : await getOtaBaseUrl();

  if (!otaBaseUrl) {
    throw new Error(
      'Base URL server OTA belum diatur. Silakan atur di Pengaturan > Base URL Server OTA.',
    );
  }
  return otaBaseUrl;
}

async function fetchOtaJson<T>(
  url: string,
  notFoundMessage: string,
  httpErrorPrefix: string,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(
        'Waktu koneksi ke server OTA habis. Periksa koneksi jaringan.',
      );
    }
    throw new Error(
      'Gagal terhubung ke server OTA. Periksa koneksi Wi-Fi atau Base URL OTA.',
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 404) {
    throw new Error(notFoundMessage);
  }
  if (!response.ok) {
    throw new Error(`${httpErrorPrefix} (HTTP ${response.status}).`);
  }

  return (await response.json()) as T;
}

export async function checkForAppUpdate(
  currentVersion: string = APP_VERSION,
  explicitOtaBaseUrl?: string,
): Promise<AppUpdateInfo> {
  const otaBaseUrl = await resolveOtaBaseUrl(explicitOtaBaseUrl);
  const normalizedCurrent = normalizeVersion(currentVersion);
  const checkUrl = `${otaBaseUrl}/api/check-update?version=${encodeURIComponent(
    normalizedCurrent,
  )}`;

  const data = await fetchOtaJson<OtaCheckUpdateResponse>(
    checkUrl,
    'Endpoint cek pembaruan tidak ditemukan di server OTA (404).',
    'Gagal mengecek pembaruan dari server OTA',
  );
  const latestTag =
    (data.tag_name ?? '').trim() ||
    (data.latest_version ? `v${normalizeVersion(data.latest_version)}` : '');
  const latestVersion = normalizeVersion(
    data.latest_version ?? latestTag ?? normalizedCurrent,
  );

  const apkDownloadUrl = buildApkDownloadUrl(
    otaBaseUrl,
    data.download_path,
    data.download_url,
  );

  const hasUpdate = Boolean(data.has_update) && (
    !latestTag || isUpdateAvailable(normalizedCurrent, latestTag)
  );

  return {
    hasUpdate,
    currentVersion: normalizedCurrent,
    latestVersion,
    latestTag: latestTag || `v${latestVersion}`,
    releaseName: data.name?.trim() || latestTag || `v${latestVersion}`,
    releaseNotes: data.notes?.trim() || '',
    publishedAt: data.published_at ?? null,
    apkDownloadUrl: hasUpdate ? apkDownloadUrl : null,
    apkFileName:
      data.apk_file?.trim() ||
      `shinsei-traceability-${latestTag || `v${latestVersion}`}.apk`,
    apkSizeBytes: typeof data.apk_size === 'number' ? data.apk_size : null,
    releaseUrl: apkDownloadUrl ?? otaBaseUrl,
  };
}

export async function fetchReleaseHistory(
  currentVersion: string = APP_VERSION,
  explicitOtaBaseUrl?: string,
): Promise<ReleaseHistoryItem[]> {
  const otaBaseUrl = await resolveOtaBaseUrl(explicitOtaBaseUrl);
  const data = await fetchOtaJson<OtaReleasesListResponse>(
    `${otaBaseUrl}/api/releases`,
    'Endpoint history rilis tidak ditemukan di server OTA (404).',
    'Gagal memuat daftar versi dari server OTA',
  );
  const rawList = Array.isArray(data.releases) ? data.releases : [];
  const normalizedCurrent = normalizeVersion(currentVersion);

  return rawList.map((item, index) => {
    const tagName =
      (item.tag_name ?? '').trim() ||
      (item.version ? `v${normalizeVersion(item.version)}` : '');
    const version = normalizeVersion(item.version ?? tagName);
    const apkDownloadUrl = buildApkDownloadUrl(otaBaseUrl, item.download_url);

    return {
      version,
      tagName: tagName || `v${version}`,
      name: item.name?.trim() || tagName || `v${version}`,
      notes: item.notes?.trim() || '',
      publishedAt: item.published_at ?? null,
      prerelease: Boolean(item.prerelease),
      apkFileName: item.apk_file?.trim() || null,
      apkSizeBytes: typeof item.apk_size === 'number' ? item.apk_size : null,
      apkDownloadUrl,
      isLatest: index === 0,
      isCurrent: Boolean(version) && compareVersions(normalizedCurrent, version) === 0,
      isNewer: Boolean(version) && isUpdateAvailable(normalizedCurrent, tagName || version),
    };
  });
}

export function releaseItemToUpdateInfo(
  item: ReleaseHistoryItem,
  currentVersion: string = APP_VERSION,
): AppUpdateInfo {
  const normalizedCurrent = normalizeVersion(currentVersion);
  return {
    hasUpdate: item.isNewer,
    currentVersion: normalizedCurrent,
    latestVersion: item.version,
    latestTag: item.tagName,
    releaseName: item.name,
    releaseNotes: item.notes,
    publishedAt: item.publishedAt,
    apkDownloadUrl: item.apkDownloadUrl,
    apkFileName:
      item.apkFileName ?? `shinsei-traceability-${item.tagName}.apk`,
    apkSizeBytes: item.apkSizeBytes,
    releaseUrl: item.apkDownloadUrl ?? '',
  };
}

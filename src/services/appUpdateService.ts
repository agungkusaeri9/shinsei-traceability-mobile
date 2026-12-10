import { APP_VERSION } from '../config/appVersion';

export const GITHUB_REPO_OWNER = 'agungkusaeri9';
export const GITHUB_REPO_NAME = 'shinsei-traceability-mobile';
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;

type GitHubReleaseAsset = {
  name?: string;
  browser_download_url?: string;
  size?: number;
};

type GitHubReleaseResponse = {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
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

export async function checkForAppUpdate(
  currentVersion: string = APP_VERSION,
): Promise<AppUpdateInfo> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(GITHUB_LATEST_RELEASE_API, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Waktu pengecekan pembaruan habis. Periksa koneksi internet.');
    }
    throw new Error('Gagal terhubung ke GitHub. Periksa koneksi internet Anda.');
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 404) {
    throw new Error('Belum ada release yang tersedia di GitHub.');
  }
  if (response.status === 403 || response.status === 429) {
    throw new Error('Batas akses GitHub API tercapai. Coba lagi beberapa saat lagi.');
  }
  if (!response.ok) {
    throw new Error(`Gagal mengecek pembaruan (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as GitHubReleaseResponse;
  const latestTag = (data.tag_name ?? '').trim();
  if (!latestTag) {
    throw new Error('Data tag release GitHub tidak ditemukan.');
  }

  const normalizedCurrent = normalizeVersion(currentVersion);
  const latestVersion = normalizeVersion(latestTag);
  const apkAsset =
    data.assets?.find(
      asset =>
        typeof asset.name === 'string' &&
        asset.name.toLowerCase().endsWith('.apk') &&
        typeof asset.browser_download_url === 'string',
    ) ?? null;

  return {
    hasUpdate: isUpdateAvailable(normalizedCurrent, latestTag),
    currentVersion: normalizedCurrent,
    latestVersion,
    latestTag,
    releaseName: data.name?.trim() || latestTag,
    releaseNotes: data.body?.trim() || '',
    publishedAt: data.published_at ?? null,
    apkDownloadUrl: apkAsset?.browser_download_url ?? null,
    apkFileName:
      apkAsset?.name ?? `shinsei-traceability-${latestTag}.apk`,
    apkSizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : null,
    releaseUrl:
      data.html_url ??
      `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/tag/${latestTag}`,
  };
}

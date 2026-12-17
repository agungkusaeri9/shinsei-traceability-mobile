import { secureStorage } from '../native/secureStorage';
import { formatUrl } from './baseUrl';

const OTA_BASE_URL_KEY = 'ota_base_url';
export const DEFAULT_OTA_PORT = 5050;

export const buildOtaUrlFromBaseUrl = (
  apiBaseUrl: string,
  port: number = DEFAULT_OTA_PORT,
): string => {
  const formatted = formatUrl(apiBaseUrl);
  if (!formatted) return '';

  const match = formatted.match(/^(https?:\/\/)(\[[^\]]+\]|[^/:?#]+)(?::\d+)?/);
  if (!match) return '';

  const [, scheme, host] = match;
  return `${scheme}${host}:${port}`;
};

export const getOtaBaseUrl = async (): Promise<string> => {
  try {
    const savedUrl = await secureStorage.getItem(OTA_BASE_URL_KEY);
    return savedUrl ? formatUrl(savedUrl) : '';
  } catch (error) {
    console.error('Error getting OTA base URL:', error);
    return '';
  }
};

export const isOtaBaseUrlSet = async (): Promise<boolean> => {
  const url = await getOtaBaseUrl();
  return url.length > 0;
};

export const setOtaBaseUrl = async (url: string): Promise<string> => {
  const formatted = formatUrl(url);
  await secureStorage.setItem(OTA_BASE_URL_KEY, formatted);
  return formatted;
};

export const clearOtaBaseUrl = async (): Promise<void> => {
  await secureStorage.removeItem(OTA_BASE_URL_KEY);
};

import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION } from '../../../config/appVersion';
import {
  fetchReleaseHistory,
  ReleaseHistoryItem,
} from '../../../services/appUpdateService';
import { getErrorMessage } from '../../../utils/errorMessage';

export const useUpdateHistoryFlow = () => {
  const [releases, setReleases] = useState<ReleaseHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHistory = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const items = await fetchReleaseHistory(APP_VERSION);
      setReleases(items);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, 'Gagal memuat history pembaruan dari server OTA'),
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(false);
  }, [loadHistory]);

  return {
    releases,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh: () => loadHistory(true),
    reload: () => loadHistory(false),
  };
};

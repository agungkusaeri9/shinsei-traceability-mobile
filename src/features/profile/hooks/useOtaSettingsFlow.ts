import { useCallback, useEffect, useState } from 'react';
import { testOtaConnectionService } from '../../../services/appUpdateService';
import { showError, showSuccess } from '../../../services/toastService';
import { formatUrl, getBaseUrl } from '../../../utils/baseUrl';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  buildOtaUrlFromBaseUrl,
  DEFAULT_OTA_PORT,
  getOtaBaseUrl,
  setOtaBaseUrl,
} from '../../../utils/otaUrl';

type Options = {
  onSaved: () => void;
};

export const useOtaSettingsFlow = ({ onSaved }: Options) => {
  const [otaBaseUrl, setOtaBaseUrlInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getOtaBaseUrl()
      .then(setOtaBaseUrlInput)
      .catch(error => {
        showError(getErrorMessage(error, 'Gagal memuat Base URL OTA'));
      });
  }, []);

  const handleChangeOtaBaseUrl = useCallback((value: string) => {
    setOtaBaseUrlInput(value);
  }, []);

  const handleCopyFromBaseUrl = useCallback(async () => {
    try {
      const existingBaseUrl = await getBaseUrl();
      const derivedOtaUrl = buildOtaUrlFromBaseUrl(
        existingBaseUrl,
        DEFAULT_OTA_PORT,
      );
      if (!derivedOtaUrl) {
        showError('Base URL API belum diatur');
        return;
      }

      setOtaBaseUrlInput(derivedOtaUrl);
      showSuccess(
        `Disalin dari Base URL API (port ${DEFAULT_OTA_PORT})`,
      );
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal membaca Base URL API'));
    }
  }, []);

  const handleTest = useCallback(async () => {
    if (!otaBaseUrl.trim()) {
      showError('Base URL OTA tidak boleh kosong');
      return;
    }

    setIsTesting(true);
    try {
      const formattedUrl = formatUrl(otaBaseUrl);
      setOtaBaseUrlInput(formattedUrl);
      const result = await testOtaConnectionService(formattedUrl);
      if (result.success) {
        showSuccess(result.message || 'Server OTA terhubung!');
        return;
      }
      showError(result.message || 'Server OTA tidak dapat dijangkau');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal melakukan tes koneksi OTA'));
    } finally {
      setIsTesting(false);
    }
  }, [otaBaseUrl]);

  const handleSave = useCallback(async () => {
    if (!otaBaseUrl.trim()) {
      showError('Base URL OTA tidak boleh kosong');
      return;
    }

    setIsSaving(true);
    try {
      const formattedUrl = await setOtaBaseUrl(otaBaseUrl);
      setOtaBaseUrlInput(formattedUrl);
      showSuccess('Base URL OTA berhasil disimpan secara aman');
      onSaved();
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal menyimpan Base URL OTA'));
    } finally {
      setIsSaving(false);
    }
  }, [otaBaseUrl, onSaved]);

  return {
    otaBaseUrl,
    isTesting,
    isSaving,
    handleChangeOtaBaseUrl,
    handleCopyFromBaseUrl,
    handleTest,
    handleSave,
  };
};

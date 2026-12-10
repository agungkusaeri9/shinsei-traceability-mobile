import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppUpdateInfo,
  checkForAppUpdate,
} from '../services/appUpdateService';
import { appUpdater } from '../native/appUpdater';
import {
  showError,
  showInfo,
  showSuccess,
  showWarning,
} from '../services/toastService';
import { getErrorMessage } from '../utils/errorMessage';

export function useAppUpdate() {
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const progressSubRef = useRef<(() => void) | null>(null);

  const cleanupProgressListener = useCallback(() => {
    if (progressSubRef.current) {
      progressSubRef.current();
      progressSubRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupProgressListener();
    };
  }, [cleanupProgressListener]);

  const checkUpdate = useCallback(async () => {
    if (isChecking || isDownloading) return;

    setIsChecking(true);
    try {
      const info = await checkForAppUpdate();
      setUpdateInfo(info);

      if (info.hasUpdate) {
        setShowUpdateModal(true);
      } else {
        showSuccess(
          `Aplikasi sudah menggunakan versi terbaru (v${info.currentVersion})`,
          'Versi Terbaru',
        );
      }
    } catch (error) {
      showError(
        getErrorMessage(error, 'Gagal mengecek pembaruan aplikasi'),
        'Cek Pembaruan Gagal',
      );
    } finally {
      setIsChecking(false);
    }
  }, [isChecking, isDownloading]);

  const closeUpdateModal = useCallback(() => {
    if (isDownloading) return;
    setShowUpdateModal(false);
  }, [isDownloading]);

  const startUpdate = useCallback(async () => {
    if (!updateInfo || isDownloading) return;

    if (!updateInfo.apkDownloadUrl) {
      showWarning(
        `File APK untuk ${updateInfo.latestTag} belum tersedia di GitHub Release.`,
        'APK Belum Tersedia',
      );
      return;
    }

    if (!appUpdater.isAvailable) {
      showError(
        'Module pembaruan hanya tersedia di aplikasi Android.',
        'Tidak Didukung',
      );
      return;
    }

    setIsDownloading(true);
    setDownloadProgress(0);
    cleanupProgressListener();

    try {
      progressSubRef.current = appUpdater.subscribeProgress(event => {
        setDownloadProgress(event.progress);
      });

      const fileName =
        updateInfo.apkFileName ??
        `shinsei-traceability-${updateInfo.latestTag}.apk`;

      await appUpdater.downloadAndInstall(updateInfo.apkDownloadUrl, fileName);
      setShowUpdateModal(false);
      showInfo(
        'APK selesai diunduh. Lanjutkan instalasi pada layar sistem.',
        'Siap Diinstall',
      );
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';

      if (code === 'INSTALL_PERMISSION_REQUIRED') {
        showWarning(
          "Aktifkan izin 'Install unknown apps' pada Pengaturan, lalu tekan Update lagi.",
          'Izin Diperlukan',
        );
      } else {
        showError(
          getErrorMessage(error, 'Gagal mengunduh pembaruan aplikasi'),
          'Update Gagal',
        );
      }
    } finally {
      cleanupProgressListener();
      setIsDownloading(false);
    }
  }, [cleanupProgressListener, isDownloading, updateInfo]);

  return {
    isChecking,
    isDownloading,
    downloadProgress,
    updateInfo,
    showUpdateModal,
    checkUpdate,
    closeUpdateModal,
    startUpdate,
  };
}

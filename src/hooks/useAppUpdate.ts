import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  AppUpdateInfo,
  checkForAppUpdate,
  ReleaseHistoryItem,
  releaseItemToUpdateInfo,
} from '../services/appUpdateService';
import { APP_VERSION } from '../config/appVersion';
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
  const awaitingPermissionRef = useRef(false);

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
    awaitingPermissionRef.current = false;
    setShowUpdateModal(false);
  }, [isDownloading]);

  const selectReleaseForUpdate = useCallback(
    async (item: ReleaseHistoryItem, currentVersion: string = APP_VERSION) => {
      if (isDownloading) return;
      awaitingPermissionRef.current = false;
      const info = releaseItemToUpdateInfo(item, currentVersion);
      setUpdateInfo(info);

      if (appUpdater.isAvailable && info.apkDownloadUrl) {
        const fileName =
          info.apkFileName ?? `shinsei-traceability-${info.latestTag}.apk`;
        try {
          const cached = await appUpdater.hasDownloadedApk(
            fileName,
            info.apkSizeBytes ?? 0,
          );
          if (cached) {
            await appUpdater.installDownloadedApk(fileName);
            return;
          }
        } catch (error) {
          const code =
            typeof error === 'object' && error !== null && 'code' in error
              ? String((error as { code?: unknown }).code)
              : '';
          if (code === 'INSTALL_PERMISSION_REQUIRED') {
            awaitingPermissionRef.current = true;
            showWarning(
              "Aktifkan izin 'Install unknown apps' pada Pengaturan, lalu kembali ke aplikasi.",
              'Izin Diperlukan',
            );
            return;
          }
          // Fall back to showing modal if direct cached install fails.
        }
      }

      setShowUpdateModal(true);
    },
    [isDownloading],
  );

  const startUpdate = useCallback(async () => {
    if (!updateInfo || isDownloading) return;

    if (!updateInfo.apkDownloadUrl) {
      showWarning(
        `File APK untuk ${updateInfo.latestTag} belum tersedia di server OTA.`,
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

    const fileName =
      updateInfo.apkFileName ??
      `shinsei-traceability-${updateInfo.latestTag}.apk`;

    setIsDownloading(true);
    setDownloadProgress(0);
    cleanupProgressListener();

    try {
      const cached = await appUpdater.hasDownloadedApk(
        fileName,
        updateInfo.apkSizeBytes ?? 0,
      );
      if (cached) {
        await appUpdater.installDownloadedApk(fileName);
        awaitingPermissionRef.current = false;
        setShowUpdateModal(false);
        return;
      }

      progressSubRef.current = appUpdater.subscribeProgress(event => {
        setDownloadProgress(event.progress);
      });

      await appUpdater.downloadAndInstall(updateInfo.apkDownloadUrl, fileName);
      awaitingPermissionRef.current = false;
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
        awaitingPermissionRef.current = true;
        showWarning(
          "Aktifkan izin 'Install unknown apps' pada Pengaturan, lalu kembali ke aplikasi.",
          'Izin Diperlukan',
        );
      } else {
        awaitingPermissionRef.current = false;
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

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async nextState => {
      if (
        nextState !== 'active' ||
        !awaitingPermissionRef.current ||
        isDownloading ||
        !appUpdater.isAvailable
      ) {
        return;
      }

      awaitingPermissionRef.current = false;
      try {
        const allowed = await appUpdater.canInstallPackages();
        if (allowed) {
          startUpdate();
        }
      } catch {
        // Ignore check failures; user can still tap Update manually.
      }
    });

    return () => subscription.remove();
  }, [isDownloading, startUpdate]);

  return {
    isChecking,
    isDownloading,
    downloadProgress,
    updateInfo,
    showUpdateModal,
    checkUpdate,
    closeUpdateModal,
    selectReleaseForUpdate,
    startUpdate,
  };
}

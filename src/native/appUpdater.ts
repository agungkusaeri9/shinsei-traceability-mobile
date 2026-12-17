import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export type AppUpdateProgressEvent = {
  bytesDownloaded: number;
  totalBytes: number;
  progress: number;
};

type AppUpdaterNativeModule = {
  canInstallPackages(): Promise<boolean>;
  openInstallPermissionSettings(): Promise<boolean>;
  hasDownloadedApk?(fileName: string, expectedSizeBytes: number): Promise<boolean>;
  installDownloadedApk?(fileName: string): Promise<boolean>;
  downloadAndInstall(url: string, fileName: string): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
};

const nativeUpdater = NativeModules.AppUpdater as
  | AppUpdaterNativeModule
  | undefined;

const requireUpdater = (): AppUpdaterNativeModule => {
  if (Platform.OS !== 'android' || !nativeUpdater) {
    throw new Error('Pembaruan aplikasi langsung hanya tersedia pada build Android native');
  }
  return nativeUpdater;
};

export const appUpdater = {
  isAvailable: Platform.OS === 'android' && Boolean(nativeUpdater),
  canInstallPackages: () => requireUpdater().canInstallPackages(),
  openInstallPermissionSettings: () =>
    requireUpdater().openInstallPermissionSettings(),
  hasDownloadedApk: async (
    fileName: string,
    expectedSizeBytes: number = 0,
  ): Promise<boolean> => {
    const updater = requireUpdater();
    if (!updater.hasDownloadedApk) {
      return false;
    }
    return updater.hasDownloadedApk(fileName, expectedSizeBytes);
  },
  installDownloadedApk: (fileName: string) => {
    const updater = requireUpdater();
    if (!updater.installDownloadedApk) {
      throw new Error('Installer cache belum tersedia di native module');
    }
    return updater.installDownloadedApk(fileName);
  },
  downloadAndInstall: (url: string, fileName: string) =>
    requireUpdater().downloadAndInstall(url, fileName),
  subscribeProgress: (listener: (event: AppUpdateProgressEvent) => void) => {
    const updater = requireUpdater();
    const emitter = new NativeEventEmitter(updater);
    const subscription = emitter.addListener(
      'AppUpdateDownloadProgress',
      listener,
    );
    return () => subscription.remove();
  },
};

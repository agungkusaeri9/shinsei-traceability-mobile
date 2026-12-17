import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useAppUpdate } from '../src/hooks/useAppUpdate';
import { appUpdater } from '../src/native/appUpdater';
import { ReleaseHistoryItem } from '../src/services/appUpdateService';

jest.mock('../src/native/appUpdater', () => ({
  appUpdater: {
    isAvailable: true,
    canInstallPackages: jest.fn().mockResolvedValue(true),
    openInstallPermissionSettings: jest.fn(),
    hasDownloadedApk: jest.fn(),
    installDownloadedApk: jest.fn().mockResolvedValue(true),
    downloadAndInstall: jest.fn().mockResolvedValue(true),
    subscribeProgress: jest.fn(() => jest.fn()),
  },
}));

jest.mock('../src/services/toastService', () => ({
  showError: jest.fn(),
  showInfo: jest.fn(),
  showSuccess: jest.fn(),
  showWarning: jest.fn(),
}));

const mockedUpdater = appUpdater as jest.Mocked<typeof appUpdater>;

describe('useAppUpdate cached APK install', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('installs directly without re-downloading when APK is already cached', async () => {
    mockedUpdater.hasDownloadedApk.mockResolvedValue(true);

    let hookApi!: ReturnType<typeof useAppUpdate>;
    function Harness() {
      hookApi = useAppUpdate();
      return null;
    }

    await act(async () => {
      ReactTestRenderer.create(<Harness />);
    });

    const item: ReleaseHistoryItem = {
      version: '1.4.10',
      tagName: 'v1.4.10',
      name: 'v1.4.10',
      notes: 'Release notes',
      publishedAt: '2026-12-17T00:00:00Z',
      prerelease: false,
      apkFileName: 'shinsei-traceability-v1.4.10.apk',
      apkSizeBytes: 28186214,
      apkDownloadUrl:
        'http://192.168.1.50:5050/releases/v1.4.10/shinsei-traceability-v1.4.10.apk',
      isLatest: true,
      isCurrent: true,
      isNewer: false,
    };

    await act(async () => {
      await hookApi.selectReleaseForUpdate(item, '1.4.10');
    });

    expect(mockedUpdater.hasDownloadedApk).toHaveBeenCalledWith(
      'shinsei-traceability-v1.4.10.apk',
      28186214,
    );
    expect(mockedUpdater.installDownloadedApk).toHaveBeenCalledWith(
      'shinsei-traceability-v1.4.10.apk',
    );
    expect(mockedUpdater.downloadAndInstall).not.toHaveBeenCalled();
    expect(hookApi.showUpdateModal).toBe(false);
  });
});

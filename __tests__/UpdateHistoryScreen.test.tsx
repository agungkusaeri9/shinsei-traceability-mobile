import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import SettingsHomeScreen from '../src/features/profile/screens/SettingsHomeScreen';
import UpdateHistoryScreen from '../src/features/profile/screens/UpdateHistoryScreen';
import { fetchReleaseHistory } from '../src/services/appUpdateService';
import { getOtaBaseUrl } from '../src/utils/otaUrl';

const mockSelectReleaseForUpdate = jest.fn();
const mockCheckUpdate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void | (() => void)) => {
    const ReactRef = require('react');
    ReactRef.useEffect(() => cb(), [cb]);
  },
}));

jest.mock('../src/utils/otaUrl', () => ({
  getOtaBaseUrl: jest.fn(),
}));

jest.mock('../src/services/appUpdateService', () => {
  const actual = jest.requireActual('../src/services/appUpdateService');
  return {
    ...actual,
    fetchReleaseHistory: jest.fn(),
  };
});

jest.mock('../src/hooks/useAppUpdate', () => ({
  useAppUpdate: () => ({
    isChecking: false,
    isDownloading: false,
    downloadProgress: 0,
    updateInfo: null,
    showUpdateModal: false,
    checkUpdate: mockCheckUpdate,
    closeUpdateModal: jest.fn(),
    selectReleaseForUpdate: mockSelectReleaseForUpdate,
    startUpdate: jest.fn(),
  }),
}));

const mockedGetOtaBaseUrl = getOtaBaseUrl as jest.MockedFunction<
  typeof getOtaBaseUrl
>;
const mockedFetchHistory = fetchReleaseHistory as jest.MockedFunction<
  typeof fetchReleaseHistory
>;

describe('SettingsHomeScreen and UpdateHistoryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetOtaBaseUrl.mockResolvedValue('http://192.168.1.50:5050');
    mockedFetchHistory.mockResolvedValue([
      {
        version: '1.5.0',
        tagName: 'v1.5.0',
        name: 'Release v1.5.0',
        notes: 'Update OTA terbaru',
        publishedAt: '2026-12-17T02:00:00Z',
        prerelease: false,
        apkFileName: 'app-v1.5.0.apk',
        apkSizeBytes: 28000000,
        apkDownloadUrl: 'http://192.168.1.50:5050/releases/v1.5.0/app-v1.5.0.apk',
        isLatest: true,
        isCurrent: false,
        isNewer: true,
      },
    ]);
  });

  it('shows History Pembaruan menu in SettingsHomeScreen and navigates to UpdateHistory', async () => {
    const navigate = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SettingsHomeScreen navigation={{ navigate } as any} />,
      );
    });

    const texts = renderer.root
      .findAllByType(require('react-native').Text)
      .map(n => n.props.children)
      .flat();
    expect(texts).toContain('History Pembaruan');

    const historyTextNode = renderer.root.find(
      node =>
        node.type === require('react-native').Text &&
        node.props.children === 'History Pembaruan',
    );
    let touchable = historyTextNode.parent;
    while (touchable && typeof touchable.props.onPress !== 'function') {
      touchable = touchable.parent;
    }

    await act(async () => {
      touchable!.props.onPress();
    });

    expect(navigate).toHaveBeenCalledWith('UpdateHistory');
  });

  it('renders release history list and opens update modal when tapping version action', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <UpdateHistoryScreen navigation={{ navigate: jest.fn() } as any} />,
      );
    });

    const texts = renderer.root
      .findAllByType(require('react-native').Text)
      .map(n => n.props.children)
      .flat();

    expect(texts).toContain('v1.5.0');
    expect(texts).toContain('Update OTA terbaru');
    expect(texts).toContain('Terbaru');

    const updateBtn = renderer.root.findByProps({
      title: 'Update ke Versi Ini',
    });
    await act(async () => {
      updateBtn.props.onPress();
    });

    expect(mockSelectReleaseForUpdate).toHaveBeenCalledTimes(1);
  });
});

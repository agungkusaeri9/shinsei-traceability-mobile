import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import SettingsScreen from '../src/features/auth/screens/SettingsScreen';
import { APP_VERSION } from '../src/config/appVersion';

const mockCheckUpdate = jest.fn();
const mockCloseUpdateModal = jest.fn();
const mockStartUpdate = jest.fn();

jest.mock('../src/hooks/useConfig', () => ({
  useConfig: () => ({
    loadBaseUrl: jest.fn().mockResolvedValue('http://192.168.1.50:5051'),
    saveBaseUrl: jest.fn().mockResolvedValue(undefined),
    testPing: jest.fn().mockResolvedValue({ success: true }),
  }),
}));

jest.mock('../src/hooks/useAppUpdate', () => ({
  useAppUpdate: () => ({
    isChecking: false,
    isDownloading: false,
    downloadProgress: 0,
    updateInfo: null,
    showUpdateModal: false,
    checkUpdate: mockCheckUpdate,
    closeUpdateModal: mockCloseUpdateModal,
    startUpdate: mockStartUpdate,
  }),
}));

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows app update check in Login Settings and triggers checkUpdate on press', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SettingsScreen
          navigation={{ goBack: jest.fn() }}
          route={{ name: 'Settings' }}
        />,
      );
    });

    const texts = renderer.root
      .findAllByType(require('react-native').Text)
      .map(node => node.props.children)
      .flat();

    expect(texts).toContain('Pembaruan Aplikasi');
    expect(texts).toContain('Cek Pembaruan Aplikasi');
    expect(texts).toContain(`Versi saat ini: v${APP_VERSION}`);

    const updateButton = renderer.root.findByProps({
      accessibilityLabel: 'Cek Pembaruan Aplikasi',
    });

    await act(async () => {
      updateButton.props.onPress();
    });

    expect(mockCheckUpdate).toHaveBeenCalledTimes(1);
  });

  it('hides app update section on ChangeIPAddress route', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SettingsScreen
          navigation={{ goBack: jest.fn() }}
          route={{ name: 'ChangeIPAddress' }}
        />,
      );
    });

    const matches = renderer.root.findAllByProps({
      accessibilityLabel: 'Cek Pembaruan Aplikasi',
    });
    expect(matches).toHaveLength(0);
  });
});

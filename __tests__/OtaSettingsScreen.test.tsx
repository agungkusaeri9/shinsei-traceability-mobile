import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import OtaSettingsScreen from '../src/features/profile/screens/OtaSettingsScreen';
import { getBaseUrl } from '../src/utils/baseUrl';
import {
  buildOtaUrlFromBaseUrl,
  getOtaBaseUrl,
  setOtaBaseUrl,
} from '../src/utils/otaUrl';
import { testOtaConnectionService } from '../src/services/appUpdateService';

jest.mock('../src/utils/baseUrl', () => {
  const actual = jest.requireActual('../src/utils/baseUrl');
  return {
    ...actual,
    getBaseUrl: jest.fn(),
  };
});

jest.mock('../src/utils/otaUrl', () => {
  const actual = jest.requireActual('../src/utils/otaUrl');
  return {
    ...actual,
    getOtaBaseUrl: jest.fn(),
    setOtaBaseUrl: jest.fn(),
  };
});

jest.mock('../src/services/appUpdateService', () => ({
  testOtaConnectionService: jest.fn(),
}));

jest.mock('../src/services/toastService', () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
}));

const mockedGetBaseUrl = getBaseUrl as jest.MockedFunction<typeof getBaseUrl>;
const mockedGetOtaBaseUrl = getOtaBaseUrl as jest.MockedFunction<
  typeof getOtaBaseUrl
>;
const mockedSetOtaBaseUrl = setOtaBaseUrl as jest.MockedFunction<
  typeof setOtaBaseUrl
>;
const mockedTestOta = testOtaConnectionService as jest.MockedFunction<
  typeof testOtaConnectionService
>;

describe('OtaSettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetBaseUrl.mockResolvedValue('http://192.168.1.50:5051/api');
    mockedGetOtaBaseUrl.mockResolvedValue('');
    mockedSetOtaBaseUrl.mockResolvedValue('http://192.168.1.50:5050');
    mockedTestOta.mockResolvedValue({
      success: true,
      message: 'Server OTA terhubung',
    });
  });

  it('derives OTA URL with port 5050 from API Base URL', () => {
    expect(buildOtaUrlFromBaseUrl('http://192.168.1.50:5051/api', 5050)).toBe(
      'http://192.168.1.50:5050',
    );
    expect(buildOtaUrlFromBaseUrl('192.168.1.50', 5050)).toBe(
      'http://192.168.1.50:5050',
    );
    expect(buildOtaUrlFromBaseUrl('https://ota.local:8443/api', 5050)).toBe(
      'https://ota.local:5050',
    );
    expect(buildOtaUrlFromBaseUrl('', 5050)).toBe('');
  });

  it('copies Base URL API with port 5050, tests connection, and saves securely', async () => {
    const goBack = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <OtaSettingsScreen navigation={{ goBack }} />,
      );
    });

    const copyButton = renderer.root.findByProps({
      accessibilityLabel: 'Salin dari Base URL API (Port 5050)',
    });
    await act(async () => {
      await copyButton.props.onPress();
    });

    const input = renderer.root.findByType(require('react-native').TextInput);
    expect(input.props.value).toBe('http://192.168.1.50:5050');

    const testButton = renderer.root.findByProps({ title: 'Test' });
    await act(async () => {
      testButton.props.onPress();
    });
    expect(mockedTestOta).toHaveBeenCalledWith('http://192.168.1.50:5050');

    const saveButton = renderer.root.findByProps({ title: 'Simpan' });
    await act(async () => {
      saveButton.props.onPress();
    });
    expect(mockedSetOtaBaseUrl).toHaveBeenCalledWith('http://192.168.1.50:5050');
    expect(goBack).toHaveBeenCalledTimes(1);
  });
});

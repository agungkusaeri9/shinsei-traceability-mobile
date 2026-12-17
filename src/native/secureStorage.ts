import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

type SecureStorageNativeModule = {
  setItem(key: string, value: string): Promise<boolean>;
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<boolean>;
};

const nativeSecureStorage = NativeModules.SecureStorage as
  | SecureStorageNativeModule
  | undefined;

const hasNativeSecureStorage = (): boolean =>
  Platform.OS === 'android' && Boolean(nativeSecureStorage);

export const secureStorage = {
  isNativeAvailable: hasNativeSecureStorage(),

  async getItem(key: string): Promise<string | null> {
    if (hasNativeSecureStorage() && nativeSecureStorage) {
      return nativeSecureStorage.getItem(key);
    }
    return AsyncStorage.getItem(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    if (hasNativeSecureStorage() && nativeSecureStorage) {
      await nativeSecureStorage.setItem(key, value);
      return;
    }
    await AsyncStorage.setItem(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (hasNativeSecureStorage() && nativeSecureStorage) {
      await nativeSecureStorage.removeItem(key);
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

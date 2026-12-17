import React, { useEffect } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast, { BaseToast } from 'react-native-toast-message';

import { RootStackParamList } from './src/types';
import AuthNavigator from './src/navigation/AuthNavigator';
import AppInnerNavigator from './src/navigation/AppNavigator';
import { useAuth } from './src/hooks/useAuth';
import { initializeHttpClient } from './src/services/httpClient';
import CheckStkScreen from './src/features/stkTracking/screens/CheckStkScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();

function RootNavigator() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    initializeHttpClient();
  }, []);

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <RootStack.Screen name="App" component={AppInnerNavigator} />
      ) : (
        <RootStack.Screen name="Auth" component={AuthNavigator} />
      )}
      <RootStack.Screen name="CheckStk" component={CheckStkScreen} />
    </RootStack.Navigator>
  );
}

type ToastVariant = 'toastSuccess' | 'toastError' | 'toastWarning' | 'toastInfo';

const renderToast = (variant: ToastVariant) => (props: any) => (
  <BaseToast
    {...props}
    style={[styles.toastBase, styles[variant]]}
    contentContainerStyle={styles.toastContent}
    text1Style={styles.toastTitle}
    text2Style={styles.toastText}
    text1NumberOfLines={2}
    text2NumberOfLines={0}
  />
);

export const toastConfig = {
  success: renderToast('toastSuccess'),
  error: renderToast('toastError'),
  warning: renderToast('toastWarning'),
  info: renderToast('toastInfo'),
};

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0D1B2A" />

      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>

      <Toast
        config={toastConfig}
        position="top"
        topOffset={50}
        visibilityTime={3500}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  toastBase: {
    width: '92%',
    maxWidth: 420,
    height: 'auto',
    minHeight: 60,
    borderLeftWidth: 0,
    borderRadius: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  toastSuccess: {
    backgroundColor: '#22C55E',
  },
  toastError: {
    backgroundColor: '#EF4444',
  },
  toastWarning: {
    backgroundColor: '#F59E0B',
  },
  toastInfo: {
    backgroundColor: '#2563EB',
  },

  toastContent: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },

  toastTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 18,
    flexWrap: 'wrap',
  },
});

export default App;

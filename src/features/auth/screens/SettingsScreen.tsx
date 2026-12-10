import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import AppUpdateModal from '../../../components/AppUpdateModal';
import { APP_VERSION } from '../../../config/appVersion';
import { useAppUpdate } from '../../../hooks/useAppUpdate';
import { useSettingsFlow } from '../hooks/useSettingsFlow';

/** Minimal navigation shape — reusable across AuthStack and ProfileStack */
type Props = {
  navigation: { goBack(): void };
  route?: { name?: string };
  showAppUpdate?: boolean;
};

const SettingsScreen: React.FC<Props> = ({
  navigation,
  route,
  showAppUpdate,
}) => {
  const {
    baseUrl,
    isTesting,
    isSaving,
    handleChangeBaseUrl,
    handleTest,
    handleSave,
  } = useSettingsFlow({ onSaved: () => navigation.goBack() });
  const {
    isChecking,
    isDownloading,
    downloadProgress,
    updateInfo,
    showUpdateModal,
    checkUpdate,
    closeUpdateModal,
    startUpdate,
  } = useAppUpdate();

  const shouldShowAppUpdate =
    showAppUpdate ?? route?.name !== 'ChangeIPAddress';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.formContainer}>
            <Text style={styles.label}>Base URL API</Text>
            <Input
              placeholder="Contoh: 192.168.1.50:5051"
              value={baseUrl}
              onChangeText={handleChangeBaseUrl}
              autoCapitalize="none"
              keyboardType="url"
            />

            <View style={styles.buttonContainer}>
              <View style={styles.buttonWrapper}>
                <Button
                  title="Test"
                  onPress={handleTest}
                  isLoading={isTesting}
                  style={styles.testButton}
                />
              </View>

              <View style={styles.buttonWrapper}>
                <Button
                  title="Simpan"
                  onPress={handleSave}
                  isLoading={isSaving}
                  style={styles.saveButton}
                />
              </View>
            </View>
          </View>

          {shouldShowAppUpdate ? (
            <View style={styles.updateSection}>
              <Text style={styles.label}>Pembaruan Aplikasi</Text>
              <TouchableOpacity
                accessibilityLabel="Cek Pembaruan Aplikasi"
                style={styles.updateCard}
                activeOpacity={0.7}
                disabled={isChecking || isDownloading}
                onPress={checkUpdate}>
                <View style={styles.updateIcon}>
                  <RefreshCw size={20} color="#111827" />
                </View>
                <View style={styles.updateText}>
                  <Text style={styles.updateLabel}>Cek Pembaruan Aplikasi</Text>
                  <Text style={styles.updateDesc}>
                    {isChecking
                      ? 'Memeriksa pembaruan...'
                      : `Versi saat ini: v${APP_VERSION}`}
                  </Text>
                </View>
                {isChecking ? (
                  <ActivityIndicator size="small" color="#1A73E8" />
                ) : (
                  <Text style={styles.updateArrow}>›</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {shouldShowAppUpdate ? (
        <AppUpdateModal
          visible={showUpdateModal}
          updateInfo={updateInfo}
          isDownloading={isDownloading}
          downloadProgress={downloadProgress}
          onClose={closeUpdateModal}
          onStartUpdate={startUpdate}
        />
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  formContainer: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  buttonWrapper: {
    flex: 1,
  },
  saveButton: {
    marginTop: 0,
    backgroundColor: '#10B981',
  },
  testButton: {
    marginTop: 0,
    backgroundColor: '#1A73E8',
  },
  updateSection: {
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  updateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  updateIcon: {
    marginRight: 14,
  },
  updateText: {
    flex: 1,
  },
  updateLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  updateDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  updateArrow: {
    fontSize: 22,
    color: '#9CA3AF',
  },
});

export default SettingsScreen;

import React from 'react';
import {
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
import { Copy } from 'lucide-react-native';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useOtaSettingsFlow } from '../hooks/useOtaSettingsFlow';

type Props = {
  navigation: { goBack(): void };
};

const OtaSettingsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    otaBaseUrl,
    isTesting,
    isSaving,
    handleChangeOtaBaseUrl,
    handleCopyFromBaseUrl,
    handleTest,
    handleSave,
  } = useOtaSettingsFlow({ onSaved: () => navigation.goBack() });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.formContainer}>
            <Text style={styles.label}>Base URL Server OTA</Text>
            <Input
              placeholder="Contoh: http://192.168.1.50:5050"
              value={otaBaseUrl}
              onChangeText={handleChangeOtaBaseUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            <TouchableOpacity
              accessibilityLabel="Salin dari Base URL API (Port 5050)"
              style={styles.copyButton}
              activeOpacity={0.7}
              disabled={isTesting || isSaving}
              onPress={handleCopyFromBaseUrl}>
              <Copy size={16} color="#1A73E8" />
              <Text style={styles.copyButtonText}>
                Salin dari Base URL API (Port 5050)
              </Text>
            </TouchableOpacity>

            <View style={styles.buttonContainer}>
              <View style={styles.buttonWrapper}>
                <Button
                  title="Test"
                  onPress={handleTest}
                  isLoading={isTesting}
                  disabled={isSaving}
                  style={styles.testButton}
                />
              </View>

              <View style={styles.buttonWrapper}>
                <Button
                  title="Simpan"
                  onPress={handleSave}
                  isLoading={isSaving}
                  disabled={isTesting}
                  style={styles.saveButton}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  copyButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    marginBottom: 16,
  },
  copyButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A73E8',
  },
  buttonContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  buttonWrapper: {
    flex: 1,
  },
  testButton: {
    width: '100%',
    minHeight: 46,
    marginTop: 0,
    marginHorizontal: 0,
    borderRadius: 12,
    backgroundColor: '#1A73E8',
  },
  saveButton: {
    width: '100%',
    minHeight: 46,
    marginTop: 0,
    marginHorizontal: 0,
    borderRadius: 12,
    backgroundColor: '#10B981',
  },
});

export default OtaSettingsScreen;

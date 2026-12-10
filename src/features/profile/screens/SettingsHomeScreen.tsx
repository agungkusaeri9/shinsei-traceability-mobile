import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '../../../types';
import { Globe, RefreshCw } from 'lucide-react-native';
import { APP_VERSION } from '../../../config/appVersion';
import { useAppUpdate } from '../../../hooks/useAppUpdate';
import { formatApkSize } from '../../../services/appUpdateService';
import Modal from '../../../components/Modal';
import Button from '../../../components/Button';

type Props = {
  navigation: NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;
};

const SettingsHomeScreen: React.FC<Props> = ({ navigation }) => {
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

  const settingsItems = [
    {
      id: 'changeIp',
      label: 'Change IP Address',
      description: 'Atur Base URL / IP address server API',
      icon: <Globe size={20} color="#111827" />,
      loading: false,
    },
    {
      id: 'checkUpdate',
      label: 'Cek Pembaruan Aplikasi',
      description: isChecking
        ? 'Memeriksa pembaruan...'
        : `Versi saat ini: v${APP_VERSION}`,
      icon: <RefreshCw size={20} color="#111827" />,
      loading: isChecking,
    },
  ];

  const handleItemPress = (id: string) => {
    switch (id) {
      case 'changeIp':
        navigation.navigate('ChangeIPAddress');
        break;
      case 'checkUpdate':
        checkUpdate();
        break;
    }
  };

  const apkSizeLabel = formatApkSize(updateInfo?.apkSizeBytes ?? null);
  const progressPercent =
    downloadProgress >= 0 ? Math.min(100, Math.max(0, downloadProgress)) : 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.menuContainer}>
          {settingsItems.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                index === settingsItems.length - 1 && styles.menuItemLast,
              ]}
              activeOpacity={0.7}
              disabled={item.loading}
              onPress={() => handleItemPress(item.id)}
            >
              <View style={styles.menuIcon}>{item.icon}</View>
              <View style={styles.menuText}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                {item.description ? (
                  <Text style={styles.menuDesc}>{item.description}</Text>
                ) : null}
              </View>
              {item.loading ? (
                <ActivityIndicator size="small" color="#1A73E8" />
              ) : (
                <Text style={styles.menuArrow}>›</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={showUpdateModal && Boolean(updateInfo)}
        title="Pembaruan Tersedia"
        onClose={closeUpdateModal}
      >
        {updateInfo ? (
          <View>
            <View style={styles.versionBadgeRow}>
              <View style={styles.versionBox}>
                <Text style={styles.versionBoxLabel}>Saat Ini</Text>
                <Text style={styles.versionCurrentValue}>
                  v{updateInfo.currentVersion}
                </Text>
              </View>
              <Text style={styles.versionArrow}>→</Text>
              <View style={[styles.versionBox, styles.versionBoxLatest]}>
                <Text style={styles.versionBoxLabel}>Terbaru</Text>
                <Text style={styles.versionLatestValue}>
                  v{updateInfo.latestVersion}
                </Text>
              </View>
            </View>

            {apkSizeLabel ? (
              <Text style={styles.apkMeta}>
                Ukuran APK: {apkSizeLabel}
              </Text>
            ) : null}

            {updateInfo.releaseNotes ? (
              <View style={styles.notesContainer}>
                <Text style={styles.notesTitle}>Catatan Rilis</Text>
                <ScrollView
                  style={styles.notesScroll}
                  nestedScrollEnabled
                >
                  <Text style={styles.notesText}>
                    {updateInfo.releaseNotes}
                  </Text>
                </ScrollView>
              </View>
            ) : null}

            {isDownloading ? (
              <View style={styles.progressContainer}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Mengunduh APK...</Text>
                  <Text style={styles.progressPercent}>
                    {downloadProgress >= 0 ? `${progressPercent}%` : '...'}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width:
                          downloadProgress >= 0 ? `${progressPercent}%` : '40%',
                      },
                    ]}
                  />
                </View>
              </View>
            ) : null}

            <View style={styles.modalActions}>
              <Button
                title="Nanti"
                variant="outline"
                disabled={isDownloading}
                onPress={closeUpdateModal}
                style={styles.modalActionBtn}
              />
              <Button
                title="Update"
                variant="primary"
                isLoading={isDownloading}
                disabled={isDownloading}
                onPress={startUpdate}
                style={styles.modalActionBtn}
              />
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { paddingTop: 16, paddingBottom: 40 },
  menuContainer: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuItemLast: { borderBottomWidth: 0 },
  menuIcon: { marginRight: 14 },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 15, color: '#111827', fontWeight: '500' },
  menuDesc: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  menuArrow: { fontSize: 22, color: '#D1D5DB' },
  versionBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12,
  },
  versionBox: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  versionBoxLatest: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  versionBoxLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  versionCurrentValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  versionLatestValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  versionArrow: {
    fontSize: 18,
    color: '#9CA3AF',
    marginHorizontal: 10,
    fontWeight: '600',
  },
  apkMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  notesContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    marginBottom: 14,
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  notesScroll: {
    maxHeight: 130,
  },
  notesText: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  progressContainer: {
    marginBottom: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 12,
    color: '#1D4ED8',
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 10,
  },
});

export default SettingsHomeScreen;

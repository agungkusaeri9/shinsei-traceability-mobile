import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppUpdateModal from '../../../components/AppUpdateModal';
import Button from '../../../components/Button';
import { APP_VERSION } from '../../../config/appVersion';
import { useAppUpdate } from '../../../hooks/useAppUpdate';
import {
  formatApkSize,
  ReleaseHistoryItem,
} from '../../../services/appUpdateService';
import { ProfileStackParamList } from '../../../types';
import { useUpdateHistoryFlow } from '../hooks/useUpdateHistoryFlow';

type Props = {
  navigation: NativeStackNavigationProp<ProfileStackParamList, 'UpdateHistory'>;
};

const formatPublishedDate = (raw: string | null): string => {
  if (!raw) return '-';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const UpdateHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const { releases, isLoading, isRefreshing, errorMessage, refresh, reload } =
    useUpdateHistoryFlow();
  const {
    isChecking,
    isDownloading,
    downloadProgress,
    updateInfo,
    showUpdateModal,
    checkUpdate,
    closeUpdateModal,
    selectReleaseForUpdate,
    startUpdate,
  } = useAppUpdate();

  const renderReleaseCard = (item: ReleaseHistoryItem) => {
    const sizeLabel = formatApkSize(item.apkSizeBytes);
    const dateLabel = formatPublishedDate(item.publishedAt);
    const actionLabel = item.isNewer
      ? 'Update ke Versi Ini'
      : item.isCurrent
        ? 'Install Ulang'
        : 'Unduh & Install';

    return (
      <View key={item.tagName} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.versionRow}>
            <Text style={styles.versionTitle}>{item.tagName}</Text>
            {item.isLatest ? (
              <View style={[styles.badge, styles.badgeLatest]}>
                <Text style={styles.badgeLatestText}>Terbaru</Text>
              </View>
            ) : null}
            {item.isCurrent ? (
              <View style={[styles.badge, styles.badgeCurrent]}>
                <Text style={styles.badgeCurrentText}>Terpasang</Text>
              </View>
            ) : null}
            {item.isNewer ? (
              <View style={[styles.badge, styles.badgeUpdate]}>
                <Text style={styles.badgeUpdateText}>Update</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.metaText}>
            {dateLabel}
            {sizeLabel ? `  •  ${sizeLabel}` : ''}
          </Text>
        </View>

        <Text style={styles.notesText}>
          {item.notes || 'Tidak ada catatan rilis.'}
        </Text>

        {item.apkDownloadUrl ? (
          <Button
            title={actionLabel}
            variant={item.isNewer ? 'primary' : 'outline'}
            disabled={isDownloading}
            onPress={() => selectReleaseForUpdate(item)}
            style={styles.cardActionBtn}
            textStyle={styles.cardActionText}
          />
        ) : (
          <Text style={styles.noApkText}>File APK belum tersedia</Text>
        )}
      </View>
    );
  };

  const isOtaMissing =
    Boolean(errorMessage) && errorMessage!.includes('Base URL server OTA');

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            colors={['#1A73E8']}
            tintColor="#1A73E8"
          />
        }>
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>Versi Terpasang</Text>
            <Text style={styles.summaryVersion}>v{APP_VERSION}</Text>
          </View>
          <Button
            title="Cek Terbaru"
            variant="primary"
            isLoading={isChecking}
            disabled={isLoading || isDownloading}
            onPress={checkUpdate}
            style={styles.checkBtn}
            textStyle={styles.checkBtnText}
          />
        </View>

        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#1A73E8" />
            <Text style={styles.stateText}>Memuat daftar versi OTA...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Gagal Memuat Versi</Text>
            <Text style={styles.errorDesc}>{errorMessage}</Text>
            <View style={styles.errorActions}>
              <Button
                title="Coba Lagi"
                variant="outline"
                onPress={reload}
                style={styles.errorBtn}
                textStyle={styles.errorBtnText}
              />
              {isOtaMissing ? (
                <Button
                  title="Atur Server OTA"
                  variant="primary"
                  onPress={() => navigation.navigate('OtaSettings')}
                  style={styles.errorBtn}
                  textStyle={styles.errorBtnText}
                />
              ) : null}
            </View>
          </View>
        ) : releases.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.stateText}>
              Belum ada rilis aplikasi di server OTA.
            </Text>
          </View>
        ) : (
          releases.map(renderReleaseCard)
        )}
      </ScrollView>

      <AppUpdateModal
        visible={showUpdateModal}
        updateInfo={updateInfo}
        isDownloading={isDownloading}
        downloadProgress={downloadProgress}
        onClose={closeUpdateModal}
        onStartUpdate={startUpdate}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  summaryVersion: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  checkBtn: {
    marginHorizontal: 0,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  checkBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardHeader: {
    marginBottom: 10,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  versionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginRight: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeLatest: {
    backgroundColor: '#EFF6FF',
  },
  badgeLatestText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  badgeCurrent: {
    backgroundColor: '#ECFDF5',
  },
  badgeCurrentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
  },
  badgeUpdate: {
    backgroundColor: '#FEF3C7',
  },
  badgeUpdateText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B45309',
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 19,
    marginBottom: 12,
  },
  cardActionBtn: {
    width: '100%',
    marginHorizontal: 0,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cardActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  noApkText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  stateText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 10,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#B91C1C',
    marginBottom: 6,
  },
  errorDesc: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 19,
    marginBottom: 14,
  },
  errorActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorBtn: {
    flex: 1,
    marginHorizontal: 0,
    paddingVertical: 10,
    borderRadius: 10,
  },
  errorBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

export default UpdateHistoryScreen;

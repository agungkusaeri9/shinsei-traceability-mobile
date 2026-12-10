import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppUpdateInfo, formatApkSize } from '../services/appUpdateService';
import Button from './Button';
import Modal from './Modal';

type AppUpdateModalProps = {
  visible: boolean;
  updateInfo: AppUpdateInfo | null;
  isDownloading: boolean;
  downloadProgress: number;
  onClose: () => void;
  onStartUpdate: () => void;
};

/** Modal dialog displaying available app version info, release notes, and APK download progress. */
const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  visible,
  updateInfo,
  isDownloading,
  downloadProgress,
  onClose,
  onStartUpdate,
}) => {
  const apkSizeLabel = formatApkSize(updateInfo?.apkSizeBytes ?? null);
  const progressPercent =
    downloadProgress >= 0 ? Math.min(100, Math.max(0, downloadProgress)) : 0;
  const progressWidthStyle = {
    width: downloadProgress >= 0 ? (`${progressPercent}%` as const) : ('40%' as const),
  };

  return (
    <Modal
      visible={visible && Boolean(updateInfo)}
      title="Pembaruan Tersedia"
      onClose={onClose}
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
            <Text style={styles.apkMeta}>Ukuran APK: {apkSizeLabel}</Text>
          ) : null}

          {updateInfo.releaseNotes ? (
            <View style={styles.notesContainer}>
              <Text style={styles.notesTitle}>Catatan Rilis</Text>
              <ScrollView style={styles.notesScroll} nestedScrollEnabled>
                <Text style={styles.notesText}>{updateInfo.releaseNotes}</Text>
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
                <View style={[styles.progressFill, progressWidthStyle]} />
              </View>
            </View>
          ) : null}

          <View style={styles.modalActions}>
            <Button
              title="Nanti"
              variant="outline"
              disabled={isDownloading}
              onPress={onClose}
              style={styles.modalActionBtn}
            />
            <Button
              title="Update"
              variant="primary"
              isLoading={isDownloading}
              disabled={isDownloading}
              onPress={onStartUpdate}
              style={styles.modalActionBtn}
            />
          </View>
        </View>
      ) : null}
    </Modal>
  );
};

const styles = StyleSheet.create({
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

export default AppUpdateModal;

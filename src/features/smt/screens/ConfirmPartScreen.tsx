import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CheckCircle2,
  Circle,
  Cpu,
  ListChecks,
  MapPin,
  ScanBarcode,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import Button from '../../../components/Button';
import DetailRow from '../../../components/DetailRow';
import FinishedView from '../../../components/FinishedView';
import FlowStepIndicator from '../../../components/FlowStepIndicator';
import type { SmtStackParamList } from '../../../types';
import { colors, shadows } from '../../../theme';
import ProductSelectionList from '../components/ProductSelectionList';
import SmtHeader from '../components/SmtHeader';
import { smtProcessColors } from '../constants/processColors';
import { useSmtConfirmPartFlow } from '../hooks/useSmtConfirmPartFlow';

type Props = {
  navigation: NativeStackNavigationProp<SmtStackParamList, 'ConfirmPart'>;
};

const ConfirmPartScreen: React.FC<Props> = ({ navigation }) => {
  const {
    step,
    lotNumber,
    productSelect,
    isLoading,
    availableProducts,
    orderData,
    machineGroups,
    currentMachineIndex,
    currentMachineGroup,
    currentProductParts,
    currentTarget,
    scannedStkMap,
    totalParts,
    totalScanned,
    handleSelectProduct,
    handleReset,
  } = useSmtConfirmPartFlow();

  const navigateBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('SmtHome');
  };

  const scanStep =
    step === 'scan_product'
      ? {
          icon: <ScanBarcode color={colors.indigo} size={26} />,
          title: 'Scan Product Select',
          description: 'Scan Product Select yang sedang digunakan pada line.',
        }
      : step === 'scan_line'
      ? {
          icon: <MapPin color={colors.indigo} size={26} />,
          title: `Scan Line ${currentMachineGroup?.line?.name || '-'}`,
          description: 'Pastikan line sesuai dengan data order.',
        }
      : step === 'scan_machine'
      ? {
          icon: <Cpu color={colors.indigo} size={26} />,
          title: `Scan Machine ${currentMachineGroup?.machine?.name || '-'}`,
          description: 'Scan label mesin sebelum memeriksa urutan part.',
        }
      : null;

  return (
    <View style={styles.container}>
      <SmtHeader
        title="Confirm Part"
        subtitle="Konfirmasi urutan part SMT"
        icon={
          <ListChecks color={smtProcessColors.confirmPart.accent} size={18} />
        }
        iconBgColor={smtProcessColors.confirmPart.badgeBackground}
        onBack={step === 'scan_lot' ? navigateBack : handleReset}
      />

      {step === 'scan_lot' && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <FlowStepIndicator current={0} total={6} />
          <ScanInstruction
            icon={<ScanBarcode color={colors.indigo} size={26} />}
            title="Scan Lot Number"
            description="Scan lot produksi untuk mengambil urutan part SMT."
          />
          {isLoading && <LoadingRow label="Mencari data lot..." />}
        </ScrollView>
      )}

      {step === 'select_product' && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <FlowStepIndicator current={1} total={6} />
          <ScanInstruction
            icon={<ListChecks color={colors.indigo} size={26} />}
            title="Pilih Product"
            description={`Pilih product untuk Lot Number ${lotNumber}.`}
          />
          {isLoading ? (
            <LoadingRow label="Memuat detail product..." />
          ) : (
            <ProductSelectionList
              products={availableProducts}
              accentColor={colors.indigo}
              onSelect={handleSelectProduct}
            />
          )}
        </ScrollView>
      )}

      {scanStep && orderData && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <FlowStepIndicator
            current={
              step === 'scan_product' ? 2 : step === 'scan_line' ? 3 : 4
            }
            total={6}
          />
          <ScanInstruction {...scanStep} />
          <View style={styles.detailCard}>
            <DetailRow label="Lot Number" value={lotNumber} />
            <DetailRow
              label="Product"
              value={orderData.product?.name || '-'}
            />
            {productSelect ? (
              <DetailRow label="Product Select" value={productSelect} />
            ) : null}
            {step !== 'scan_product' ? (
              <DetailRow
                label="Machine"
                value={currentMachineGroup?.machine?.name || '-'}
              />
            ) : null}
          </View>
        </ScrollView>
      )}

      {step === 'scanning_parts' && currentMachineGroup && (
        <View style={styles.flex}>
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressText}>
                Confirmed {totalScanned}/{totalParts}
              </Text>
              <Text style={styles.machineCounter}>
                Machine {currentMachineIndex + 1}/{machineGroups.length}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${totalParts ? (totalScanned / totalParts) * 100 : 0}%`,
                  },
                ]}
              />
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.partsContent}>
            <View style={styles.machineCard}>
              <Text style={styles.machineName}>
                {currentMachineGroup.machine?.name || '-'}
              </Text>
              <Text style={styles.lineName}>
                Line {currentMachineGroup.line?.name || '-'}
              </Text>
            </View>

            {currentTarget && (
              <View style={styles.nextScanBanner}>
                <ScanBarcode color={colors.indigo} size={22} />
                <View style={styles.flex}>
                  <Text style={styles.nextScanTitle}>Scan STK berikutnya</Text>
                  <Text style={styles.nextScanText}>
                    Z {currentTarget.jetNumber} - {currentTarget.name}
                  </Text>
                </View>
                {isLoading && <ActivityIndicator color={colors.indigo} />}
              </View>
            )}

            <Text style={styles.sectionTitle}>Urutan Part berdasarkan Z Number</Text>
            {currentProductParts.map((part, index) => {
              const scannedStk = scannedStkMap.get(part.id);
              const isCurrent = currentTarget?.id === part.id;
              return (
                <View
                  key={part.id}
                  style={[
                    styles.partCard,
                    scannedStk && styles.partCardDone,
                    isCurrent && styles.partCardCurrent,
                  ]}
                >
                  <View style={styles.sequenceBadge}>
                    <Text style={styles.sequenceText}>{index + 1}</Text>
                  </View>
                  <View style={styles.zBadge}>
                    <Text style={styles.zLabel}>Z</Text>
                    <Text style={styles.zValue}>{part.jetNumber}</Text>
                  </View>
                  <View style={styles.partInfo}>
                    <Text style={styles.partNumber}>{part.name}</Text>
                    <Text style={styles.inventoryCode}>PDDM: {part.code}</Text>
                    {scannedStk ? (
                      <Text style={styles.scannedStk}>STK: {scannedStk}</Text>
                    ) : isCurrent ? (
                      <Text style={styles.waitingText}>Menunggu scan STK</Text>
                    ) : null}
                  </View>
                  {scannedStk ? (
                    <CheckCircle2 color={colors.success} size={22} />
                  ) : (
                    <Circle color={colors.textMuted} size={22} />
                  )}
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.bottomBar}>
            <Button
              title="Batalkan Confirm Part"
              variant="outline"
              onPress={handleReset}
              style={styles.resetButton}
            />
          </View>
        </View>
      )}

      {step === 'finished' && orderData && (
        <FinishedView
          title="Confirm Part OK!"
          subtitle="Semua part sesuai dengan urutan Z Number"
          resetLabel="Confirm Lot Lain"
          onReset={handleReset}
          summary={
            <>
              <DetailRow label="Lot Number" value={lotNumber} layout="column" />
              <DetailRow
                label="Product"
                value={orderData.product?.name || '-'}
                layout="column"
              />
              <DetailRow
                label="Product Select"
                value={productSelect}
                layout="column"
              />
              <DetailRow
                label="Total Part Sesuai"
                value={String(totalScanned)}
                layout="column"
              />
            </>
          }
        />
      )}
    </View>
  );
};

const ScanInstruction = ({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) => (
  <View style={styles.infoCard}>
    {icon}
    <View style={styles.flex}>
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.infoText}>{description}</Text>
    </View>
  </View>
);

const LoadingRow = ({ label }: { label: string }) => (
  <View style={styles.loadingRow}>
    <ActivityIndicator color={colors.indigo} />
    <Text style={styles.loadingText}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12, backgroundColor: `${colors.indigo}12` },
  infoTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  infoText: { marginTop: 3, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 20 },
  loadingText: { fontSize: 13, color: colors.textMuted },
  detailCard: { marginTop: 16, padding: 16, borderRadius: 12, backgroundColor: colors.surface, ...shadows.sm },
  progressSection: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.surface },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressText: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  machineCounter: { fontSize: 12, fontWeight: '700', color: colors.indigo },
  progressTrack: { height: 7, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.surfaceVariant },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.indigo },
  partsContent: { padding: 16, paddingBottom: 100 },
  machineCard: { alignItems: 'center', marginBottom: 12, padding: 12, borderRadius: 10, backgroundColor: `${colors.indigo}10` },
  machineName: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  lineName: { marginTop: 2, fontSize: 12, color: colors.textSecondary },
  nextScanBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: `${colors.indigo}50`, backgroundColor: `${colors.indigo}12` },
  nextScanTitle: { fontSize: 12, color: colors.textSecondary },
  nextScanText: { marginTop: 2, fontSize: 15, fontWeight: '700', color: colors.indigo },
  sectionTitle: { marginBottom: 10, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  partCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.surfaceVariant, backgroundColor: colors.surface, ...shadows.sm },
  partCardDone: { borderColor: `${colors.success}60`, backgroundColor: `${colors.success}08` },
  partCardCurrent: { borderWidth: 2, borderColor: colors.indigo },
  sequenceBadge: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surfaceVariant },
  sequenceText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  zBadge: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: `${colors.indigo}15` },
  zLabel: { fontSize: 9, fontWeight: '700', color: colors.indigo },
  zValue: { fontSize: 16, fontWeight: '800', color: colors.indigo },
  partInfo: { flex: 1 },
  partNumber: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  inventoryCode: { marginTop: 2, fontSize: 11, color: colors.textMuted },
  scannedStk: { marginTop: 4, fontSize: 11, fontWeight: '700', color: colors.success },
  waitingText: { marginTop: 4, fontSize: 11, fontWeight: '700', color: colors.indigo },
  bottomBar: { position: 'absolute', right: 0, bottom: 0, left: 0, padding: 12, borderTopWidth: 1, borderTopColor: colors.surfaceVariant, backgroundColor: colors.surface, ...shadows.md },
  resetButton: { width: '100%', paddingVertical: 10 },
});

export default ConfirmPartScreen;

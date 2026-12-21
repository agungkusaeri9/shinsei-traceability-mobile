import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  ArrowLeftRight,
  ScanBarcode,
  CheckCircle2,
  Package,
  Layers,
  AlertCircle,
} from 'lucide-react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { SmtStackParamList } from '../../../types';
import { colors, shadows } from '../../../theme';
import Button from '../../../components/Button';
import SmtHeader from '../components/SmtHeader';
import { useSmtPartChangingFlow } from '../hooks/useSmtPartChangingFlow';
import DetailRow from '../../../components/DetailRow';
import FinishedView from '../../../components/FinishedView';
import FlowStepIndicator from '../../../components/FlowStepIndicator';
import AvailableStkModal from '../components/AvailableStkModal';
import ProductSelectionList from '../components/ProductSelectionList';
import Input from '../../../components/Input';
import { isValidZNumber } from '../utils/partChangingValidation';
import { smtProcessColors } from '../constants/processColors';
import ZNumberSelectionModal from '../components/ZNumberSelectionModal';

type Props = {
  navigation: NativeStackNavigationProp<SmtStackParamList, 'PartChanging'>;
};

const PartChangingScreen: React.FC<Props> = ({ navigation }) => {
  const stationScrollRef = React.useRef<ScrollView>(null);
  const {
    step,
    lotNumber,
    isLoading,
    isSubmitting,
    availableProducts,
    orderData,
    productSelect,
    partChangeItems,
    selectedItemIndex,
    selectedLine,
    selectedMachine,
    selectedItemForModal,
    setSelectedItemForModal,
    pendingOldStkSelection,
    setPendingOldStkSelection,
    headerSubtitle,
    replacedCount,
    handleZNumberChange,
    handleConfirmZNumber,
    handleContinueChanging,
    handleCancelCurrentPart,
    handleSelectProduct,
    handleSelectPendingZNumber,
    handleFinish,
    handleReset,
  } = useSmtPartChangingFlow();

  const selectedItem =
    selectedItemIndex === null ? null : partChangeItems[selectedItemIndex];
  const visiblePartItems =
    step === 'scan_old_stk'
      ? partChangeItems.map((item, index) => ({ item, index }))
      : selectedItem && selectedItemIndex !== null
      ? [{ item: selectedItem, index: selectedItemIndex }]
      : [];
  const zNumberError =
    selectedItem?.enteredZNumber &&
    !isValidZNumber(selectedItem.enteredZNumber, selectedItem.zNumber)
      ? 'Z Number tidak sesuai'
      : undefined;
  const isZNumberValid = Boolean(
    selectedItem?.enteredZNumber &&
      isValidZNumber(selectedItem.enteredZNumber, selectedItem.zNumber),
  );
  const remainingItems = partChangeItems.filter(item => !item.replaced);
  const availableLineLabel = Array.from(
    new Set(
      (remainingItems.length > 0 ? remainingItems : partChangeItems).map(
        item => item.lineName || String(item.lineId ?? '-'),
      ),
    ),
  ).join(', ');
  const availableMachineLabel = Array.from(
    new Set(
      remainingItems
        .filter(item =>
          selectedLine?.id != null
            ? item.lineId === selectedLine.id
            : item.lineName === selectedLine?.name,
        )
        .map(item => item.machineName || String(item.machineId ?? '-')),
    ),
  ).join(', ');

  const bringZNumberIntoView = () => {
    setTimeout(() => {
      stationScrollRef.current?.scrollTo({ y: 100, animated: true });
    }, 250);
  };

  return (
    <View style={styles.container}>
      <SmtHeader
        title="Part Changing"
        subtitle={headerSubtitle}
        icon={
          <ArrowLeftRight color={smtProcessColors.changing.accent} size={18} />
        }
        iconBgColor={smtProcessColors.changing.badgeBackground}
        onBack={() =>
          step === 'scan_lot'
            ? navigation.canGoBack()
              ? navigation.goBack()
              : navigation.navigate('SmtHome')
            : handleReset()
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
        style={styles.content}
      >
        {/* ── Step 1: Scan Lot Number ──────────────────────── */}
        {step === 'scan_lot' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <FlowStepIndicator
              current={0}
              total={4}
              activeColor={colors.orange}
            />

            <View style={styles.infoCard}>
              <ScanBarcode color={colors.orange} size={24} />
              <Text style={styles.infoText}>
                Scan Lot Number untuk memulai proses Part Changing
              </Text>
            </View>

            {isLoading && (
              <View style={styles.loadingField}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>
                  Mencari data lot number...
                </Text>
              </View>
            )}
          </ScrollView>
        )}

        {/* ── Step 1b: Select Product ───────────────────────── */}
        {step === 'select_product' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.infoCard}>
              <Layers color={colors.orange} size={24} />
              <Text style={styles.infoText}>
                Pilih Product untuk Lot Number: {lotNumber}
              </Text>
            </View>

            {isLoading ? (
              <View style={styles.loadingField}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>Memuat detail product...</Text>
              </View>
            ) : (
              <ProductSelectionList
                products={availableProducts}
                accentColor={colors.orange}
                onSelect={handleSelectProduct}
              />
            )}
          </ScrollView>
        )}

        {/* ── Step 2: Scan Product Select ───────────────────── */}
        {step === 'empty_details' && (
          <View style={styles.emptyDetailsContainer}>
            <View style={styles.emptyDetailsIcon}>
              <AlertCircle color={colors.danger} size={48} />
            </View>
            <Text style={styles.emptyDetailsTitle}>
              Detail order tidak tersedia
            </Text>
            <Text style={styles.emptyDetailsDescription}>
              Data detail SMT untuk Lot Number {lotNumber} kosong. Proses Part
              Changing tidak dapat dilanjutkan. Silakan coba Lot Number lain.
            </Text>
            <Button
              title="Coba Lot Number Lain"
              onPress={handleReset}
              style={styles.emptyDetailsButton}
            />
          </View>
        )}

        {step === 'scan_product' && orderData && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <FlowStepIndicator
              current={2}
              total={4}
              activeColor={colors.orange}
            />

            <View style={styles.detailCard}>
              <DetailRow label="Lot Number" value={lotNumber} layout="column" />
              <DetailRow
                label="Customer"
                value={orderData.customer?.name || '-'}
                layout="column"
              />
              <DetailRow
                label="PCB Model"
                value={orderData.product?.name || '-'}
                layout="column"
              />
              <DetailRow
                label="Face"
                value={orderData.pcbModelFace}
                layout="column"
              />
            </View>

            <View style={styles.infoCard}>
              <Layers color={colors.orange} size={24} />
              <Text style={styles.infoText}>
                Scan Product Select (satu kali saja)
              </Text>
            </View>
          </ScrollView>
        )}

        {/* ── Part changing validation flow ─────────────────── */}
        {(step === 'scan_old_stk' ||
          step === 'scan_line' ||
          step === 'scan_machine' ||
          step === 'scan_new_stk' ||
          step === 'input_z_number' ||
          step === 'part_confirmed') &&
          orderData && (
            <View style={styles.flowContent}>
              {/* Progress */}
              <View style={styles.progressBar}>
                <Text style={styles.progressText}>
                  Progress: {replacedCount} / {partChangeItems.length} diganti
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${
                          partChangeItems.length > 0
                            ? (replacedCount / partChangeItems.length) * 100
                            : 0
                        }%`,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Loading indicator */}
              {isLoading && (
                <View style={styles.loadingField}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>Mencari data STK...</Text>
                </View>
              )}

              <ScrollView
                ref={stationScrollRef}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.stkListContent}
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
              >
                {step === 'input_z_number' && selectedItem && (
                  <View style={styles.zNumberCard}>
                    <Text style={styles.zNumberTitle}>Validasi Z Number</Text>
                    <Text style={styles.zNumberDescription}>
                      {selectedItem.replacedStk} →{' '}
                      {selectedItem.replacedWithStk}
                    </Text>
                    <Input
                      label="Z Number"
                      value={selectedItem.enteredZNumber || ''}
                      onChangeText={handleZNumberChange}
                      placeholder="Masukkan Z Number"
                      keyboardType="number-pad"
                      returnKeyType="done"
                      error={zNumberError}
                      onFocus={bringZNumberIntoView}
                      autoFocus
                    />
                    {isZNumberValid && (
                      <View style={styles.zNumberSuccess}>
                        <CheckCircle2 color={colors.success} size={18} />
                        <Text style={styles.zNumberSuccessText}>
                          Z Number sesuai
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {step === 'scan_line' && (
                  <View style={styles.detailCard}>
                    <DetailRow
                      label="Customer"
                      value={orderData.customer?.name || '-'}
                      layout="column"
                    />
                    <DetailRow
                      label="PCB Model"
                      value={orderData.product?.name || '-'}
                      layout="column"
                    />
                    <DetailRow
                      label="Product Select"
                      value={productSelect}
                      layout="column"
                    />
                    <DetailRow
                      label="Line Tersedia"
                      value={availableLineLabel || '-'}
                      layout="column"
                    />
                  </View>
                )}

                {step === 'scan_machine' && (
                  <View style={styles.detailCard}>
                    <DetailRow
                      label="Line Terpilih"
                      value={selectedLine?.name || '-'}
                      layout="column"
                    />
                    <DetailRow
                      label="Machine Tersedia"
                      value={availableMachineLabel || '-'}
                      layout="column"
                    />
                  </View>
                )}

                {(step === 'scan_old_stk' ||
                  step === 'scan_new_stk' ||
                  step === 'input_z_number') && (
                  <View style={styles.detailCard}>
                    <DetailRow
                      label="Line"
                      value={selectedLine?.name || '-'}
                      layout="column"
                    />
                    <DetailRow
                      label="Machine"
                      value={selectedMachine?.name || '-'}
                      layout="column"
                    />
                    {selectedItem && (
                      <DetailRow
                        label="Part No."
                        value={selectedItem.partNumber}
                        layout="column"
                      />
                    )}
                  </View>
                )}

                {step === 'part_confirmed' && selectedItem && (
                  <View style={styles.confirmedCard}>
                    <CheckCircle2 color={colors.success} size={32} />
                    <Text style={styles.confirmedTitle}>
                      Part berhasil divalidasi
                    </Text>
                    <Text style={styles.confirmedDescription}>
                      {selectedItem.replacedStk} →{' '}
                      {selectedItem.replacedWithStk}
                    </Text>
                    <Text style={styles.confirmedMeta}>
                      Part No: {selectedItem.partNumber} • Z Number:{' '}
                      {selectedItem.enteredZNumber}
                    </Text>
                  </View>
                )}

                <View style={styles.scanHint}>
                  {step === 'part_confirmed' ? (
                    <CheckCircle2 color={colors.success} size={18} />
                  ) : (
                    <ScanBarcode color={colors.orange} size={18} />
                  )}
                  <Text style={styles.scanHintText}>
                    {step === 'scan_old_stk'
                      ? `Scan STK lama pada ${
                          selectedLine?.name || 'Line terpilih'
                        } / ${
                          selectedMachine?.name || 'Machine terpilih'
                        } untuk memilih part secara otomatis.`
                      : step === 'scan_line'
                      ? 'Scan Line sesuai detail order.'
                      : step === 'scan_machine'
                      ? `Scan Machine untuk Line ${selectedLine?.name || '-'}.`
                      : step === 'scan_new_stk'
                      ? `Scan STK baru untuk ${
                          selectedItem?.partNumber || 'part terpilih'
                        }.`
                      : step === 'input_z_number'
                      ? 'Masukkan Z Number untuk memvalidasi penggantian.'
                      : 'Pilih Ganti Part Lain atau Finish untuk menyelesaikan proses.'}
                  </Text>
                </View>

                {visiblePartItems.map(({ item, index }) => {
                  const isSelected = selectedItemIndex === index;
                  return (
                    <TouchableOpacity
                      key={`${item.inventoryCode}-${index}`}
                      activeOpacity={0.8}
                      onLongPress={() => setSelectedItemForModal(item)}
                      delayLongPress={400}
                      style={[
                        styles.partChangeItem,
                        item.replaced && styles.partChangeItemReplaced,
                        isSelected && styles.partChangeItemSelected,
                      ]}
                    >
                      <View style={styles.partChangeItemLeft}>
                        {item.replaced ? (
                          <CheckCircle2 color={colors.success} size={20} />
                        ) : (
                          <Package color={colors.textMuted} size={20} />
                        )}
                        <View style={styles.partChangeItemInfo}>
                          <Text
                            style={[
                              styles.partChangeItemStk,
                              item.replaced && { color: colors.success },
                            ]}
                          >
                            PDDM: {item.inventoryCode}
                          </Text>
                          <Text style={styles.partChangeItemDetail}>
                            Part No: {item.partNumber}
                            {item.machineName ? ` • ${item.machineName}` : ''}
                          </Text>
                          <Text style={styles.partChangeItemDetail}>
                            Z Number: {item.zNumber}
                          </Text>
                          {item.replaced && item.replacedWithStk && (
                            <Text style={styles.replacedWithText}>
                              STK Baru: {item.replacedWithStk}
                            </Text>
                          )}
                          {isSelected && item.replacedStk && (
                            <Text style={styles.selectedOldStkText}>
                              STK Lama: {item.replacedStk}
                            </Text>
                          )}
                        </View>
                      </View>
                      {isSelected ? (
                        <View style={styles.selectedBadge}>
                          <Text style={styles.selectedBadgeText}>Pilihan</Text>
                        </View>
                      ) : item.replaced ? (
                        <View style={styles.replacedBadge}>
                          <Text style={styles.replacedBadgeText}>Diganti</Text>
                        </View>
                      ) : (
                        <View style={styles.holdBadge}>
                          <Text style={styles.holdBadgeText}>
                            Hold info STK
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Bottom Bar */}
              <View style={styles.bottomBar}>
                <Button
                  title={
                    step === 'part_confirmed'
                      ? 'Ganti Part Lain'
                      : step === 'input_z_number'
                      ? 'Ulangi'
                      : step === 'scan_line'
                      ? 'Batal'
                      : 'Ulangi Station'
                  }
                  variant="outline"
                  onPress={
                    step === 'part_confirmed'
                      ? handleContinueChanging
                      : step === 'scan_line'
                      ? handleReset
                      : handleCancelCurrentPart
                  }
                  style={styles.bottomBtn}
                />
                <Button
                  title={
                    step === 'part_confirmed'
                      ? `Finish (${replacedCount}/${partChangeItems.length})`
                      : step === 'input_z_number'
                      ? 'Konfirmasi'
                      : step === 'scan_line'
                      ? replacedCount > 0
                        ? `Finish (${replacedCount}/${partChangeItems.length})`
                        : 'Scan Line'
                      : step === 'scan_machine'
                      ? 'Scan Machine'
                      : step === 'scan_new_stk'
                      ? 'Scan STK Baru'
                      : `Finish (${replacedCount}/${partChangeItems.length})`
                  }
                  onPress={
                    step === 'input_z_number'
                      ? handleConfirmZNumber
                      : handleFinish
                  }
                  disabled={
                    (step === 'scan_line' && replacedCount === 0) ||
                    step === 'scan_machine' ||
                    step === 'scan_new_stk' ||
                    (step === 'scan_old_stk' && replacedCount === 0) ||
                    (step === 'input_z_number' &&
                      (!selectedItem?.enteredZNumber ||
                        Boolean(zNumberError))) ||
                    isSubmitting
                  }
                  isLoading={isSubmitting}
                  style={styles.bottomBtn}
                />
              </View>
            </View>
          )}

        <AvailableStkModal
          detail={selectedItemForModal}
          accentColor={colors.orange}
          onClose={() => setSelectedItemForModal(null)}
        />

        <ZNumberSelectionModal
          visible={pendingOldStkSelection !== null}
          stkNumber={pendingOldStkSelection?.stkNumber || ''}
          options={(pendingOldStkSelection?.itemIndices || []).map(index => ({
            productPartId: partChangeItems[index].productPartId,
            zNumber: partChangeItems[index].zNumber,
            partNumber: partChangeItems[index].partNumber,
          }))}
          accentColor={colors.orange}
          onSelect={handleSelectPendingZNumber}
          onClose={() => setPendingOldStkSelection(null)}
        />

        {/* ── Finished ──────────────────────────────── */}
        {step === 'finished' && orderData && (
          <FinishedView
            title="Part Changing Selesai!"
            subtitle="Part berhasil di-ganti"
            resetLabel="Kembali ke SMT"
            onReset={handleReset}
            summary={
              <>
                <DetailRow
                  label="Customer"
                  value={orderData.customer?.name || '-'}
                  layout="column"
                />
                <DetailRow
                  label="PCB Model"
                  value={orderData.product?.name || '-'}
                  layout="column"
                />
                <DetailRow
                  label="Product Select"
                  value={productSelect}
                  layout="column"
                />
                <DetailRow
                  label="Total Changed"
                  value={String(replacedCount)}
                  layout="column"
                />
                <DetailRow
                  label="Total Inventory"
                  value={String(partChangeItems.length)}
                  layout="column"
                />
              </>
            }
          />
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1 },
  flowContent: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },

  // Info Card
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.orange}12`,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },

  // Loading
  loadingField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textMuted,
  },

  emptyDetailsContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyDetailsIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.danger}12`,
    marginBottom: 20,
  },
  emptyDetailsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyDetailsDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  emptyDetailsButton: {
    width: '100%',
    paddingVertical: 12,
  },

  // Detail Card
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...shadows.sm,
  },
  confirmedCard: {
    alignItems: 'center',
    backgroundColor: `${colors.success}10`,
    borderColor: `${colors.success}40`,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    padding: 20,
  },
  confirmedTitle: {
    color: colors.success,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 10,
  },
  confirmedDescription: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  confirmedMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  // Part Item (select_parts step)
  partItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
    gap: 12,
    ...shadows.sm,
  },
  partItemInfo: {
    flex: 1,
  },
  partItemStk: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  partItemDetail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },

  // Progress Bar
  progressBar: {
    padding: 16,
    paddingBottom: 8,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  progressTrack: {
    height: 8,
    backgroundColor: `${colors.textMuted}20`,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.orange,
    borderRadius: 4,
  },

  // Scan hint
  scanHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  scanHintText: { flex: 1, fontSize: 12, color: colors.textSecondary },

  // STK List
  stkListContent: { padding: 16, paddingBottom: 100 },
  partChangeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    ...shadows.sm,
  },
  partChangeItemReplaced: {
    borderColor: colors.success,
    borderWidth: 1,
  },
  partChangeItemSelected: {
    borderColor: colors.orange,
    borderWidth: 2,
  },
  partChangeItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  partChangeItemInfo: {
    flex: 1,
  },
  partChangeItemStk: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  partChangeItemDetail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  replacedWithText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
    marginTop: 2,
  },
  replacedBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  replacedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textInverse,
  },
  selectedBadge: {
    backgroundColor: colors.orange,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  selectedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textInverse,
  },
  selectedOldStkText: {
    fontSize: 12,
    color: colors.orange,
    fontWeight: '600',
    marginTop: 2,
  },
  zNumberCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...shadows.sm,
  },
  zNumberTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  zNumberDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  zNumberSuccess: {
    alignItems: 'center',
    backgroundColor: `${colors.success}12`,
    borderColor: `${colors.success}40`,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: -4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  zNumberSuccessText: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
  pendingBadge: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pendingBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  holdBadge: {
    backgroundColor: `${colors.orange}15`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  holdBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.orange,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: `${colors.textMuted}15`,
    ...shadows.md,
  },
  bottomBtn: { flex: 1, paddingVertical: 8 },

  // Button Row
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },

  scanBtn: {
    flex: 1,
    paddingVertical: 10,
  },

  submitBtn: {
    flex: 2,
    paddingVertical: 10,
  },
});

export default PartChangingScreen;

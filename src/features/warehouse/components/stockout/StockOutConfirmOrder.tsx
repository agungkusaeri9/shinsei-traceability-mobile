import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import {
  Factory,
  AlertCircle,
  ClipboardList,
  ScanBarcode,
} from 'lucide-react-native';
import { colors, shadows } from '../../../../theme';
import Button from '../../../../components/Button';
import DetailRow from '../../../../components/DetailRow';
import InfoBanner from '../InfoBanner';
import MissingPartsList from './MissingPartsList';
import StockOutCollapsibleSection from './StockOutCollapsibleSection';
import type { OrderSummary, MissingPart } from '../../types';

type Props = {
  orders: OrderSummary[];
  availableCount: number;
  missingParts: MissingPart[];
  onBack: () => void;
  onStartScan: () => void;
};

/** Stock Out step 2: review selected lot detail before scanning. */
const StockOutConfirmOrder: React.FC<Props> = ({
  orders,
  availableCount,
  missingParts,
  onBack,
  onStartScan,
}) => (
  <View style={styles.container}>
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <InfoBanner
        icon={<Factory color={colors.orange} size={20} />}
        text="Pastikan data Lot Number sudah benar sebelum memulai scan"
        bgColor={`${colors.orange}12`}
      />

      <View style={styles.stockSummary}>
        <ScanBarcode color={colors.primary} size={20} />
        <Text style={styles.stockLabel}>STK siap di-scan</Text>
        <Text style={styles.stockCount}>{availableCount}</Text>
      </View>

      <StockOutCollapsibleSection
        title="Detail Lot"
        summary={
          new Set(orders.map(order => order.lotNumber)).size === 1
            ? orders[0].lotNumber
            : `${
                new Set(orders.map(order => order.lotNumber)).size
              } lot dipilih`
        }
        icon={<ClipboardList color={colors.orange} size={18} />}
        accent={colors.orange}
        initiallyExpanded={orders.length === 1}
      >
        {orders.map((order, index) => (
          <View
            style={[styles.order, index > 0 && styles.orderDivider]}
            key={order.id}
          >
            <Text style={styles.orderNumber}>{order.lotNumber}</Text>
            <DetailRow label="Order Number" value={order.orderNumber} />
            <DetailRow label="PO Number" value={order.poNumber} />
            <DetailRow label="Customer" value={order.customerName || 'N/A'} />
            <DetailRow label="Model" value={order.productName || 'N/A'} />
            <DetailRow label="Lot Number" value={order.lotNumber} />
            <DetailRow label="Lot Quantity" value={String(order.lotQuantity)} />
          </View>
        ))}
      </StockOutCollapsibleSection>

      {availableCount === 0 && (
        <View style={styles.missingBanner}>
          <AlertCircle color={colors.warning} size={16} />
          <Text style={styles.missingBannerText}>
            Proses scan belum bisa dimulai karena STK belum tersedia.
          </Text>
        </View>
      )}

      <MissingPartsList parts={missingParts} />
    </ScrollView>

    <View style={styles.buttonRow}>
      <Button
        title="Kembali"
        variant="outline"
        onPress={onBack}
        style={styles.halfBtn}
      />
      <Button
        title="Proses"
        onPress={onStartScan}
        disabled={availableCount === 0}
        style={styles.halfBtn}
      />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 12 },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceVariant,
  },
  halfBtn: { flex: 1, minHeight: 44, justifyContent: 'center' },
  stockSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    ...shadows.sm,
  },
  stockLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  stockCount: { fontSize: 20, fontWeight: '800', color: colors.primary },
  order: { paddingVertical: 12 },
  orderDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceVariant,
  },
  orderNumber: {
    marginBottom: 4,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  missingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C715',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F59E0B30',
  },
  missingBannerText: { fontSize: 12, color: '#B45309', flex: 1 },
});

export default StockOutConfirmOrder;

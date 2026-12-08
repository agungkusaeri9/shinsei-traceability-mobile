import React from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Factory } from 'lucide-react-native';
import { colors } from '../../../../theme';
import Button from '../../../../components/Button';
import InfoBanner from '../InfoBanner';
import InlineDropdown from '../InlineDropdown';
import type { DropdownOption } from '../InlineDropdown';
import type { StockOutOrderStatus } from '../../types';

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  loadingOrders: boolean;
  orderStatuses: StockOutOrderStatus[];
  onToggleOrderStatus: (status: StockOutOrderStatus) => void;
  orderOptions: DropdownOption[];
  selectedOrderId: number | null;
  onSelectOrder: (id: string) => void;
  onToggleDropdown: (open: boolean) => void;
  onSearch: () => void;
  loadingOrderDetail: boolean;
  onCancel: () => void;
  scrollEnabled?: boolean;
};

/** Stock Out step 1: pick a Work Order and search its detail. */
const StockOutSelectOrder: React.FC<Props> = ({
  refreshing,
  onRefresh,
  loadingOrders,
  orderStatuses,
  onToggleOrderStatus,
  orderOptions,
  selectedOrderId,
  onSelectOrder,
  onToggleDropdown,
  onSearch,
  loadingOrderDetail,
  onCancel,
  scrollEnabled = true,
}) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={styles.scrollContent}
    keyboardShouldPersistTaps="handled"
    scrollEnabled={scrollEnabled}
    refreshControl={
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        colors={[colors.orange]}
        tintColor={colors.orange}
      />
    }>
    <InfoBanner
      icon={<Factory color={colors.orange} size={20} />}
      text="Pilih Order untuk memulai proses stock out"
      bgColor={`${colors.orange}12`}
    />

    <View style={styles.filterSection}>
      <Text style={styles.filterLabel}>Tampilkan status</Text>
      <View style={styles.filterRow}>
        {(
          [
            { value: 'created', label: 'Created' },
            { value: 'partial', label: 'Partial' },
          ] as const
        ).map(option => {
          const isSelected = orderStatuses.includes(option.value);
          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={0.7}
              style={[
                styles.filterChip,
                isSelected && styles.filterChipSelected,
              ]}
              onPress={() => onToggleOrderStatus(option.value)}
              disabled={loadingOrderDetail}
              accessibilityRole="checkbox"
              accessibilityLabel={`Tampilkan Order ${option.label}`}
              accessibilityState={{
                checked: isSelected,
                disabled: loadingOrderDetail,
              }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  isSelected && styles.filterChipTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>

    {loadingOrders ? (
      <View style={styles.loadingField}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.loadingText}>Memuat data Order...</Text>
      </View>
    ) : (
      <InlineDropdown
        label="Order"
        options={orderOptions}
        selectedValue={selectedOrderId ? String(selectedOrderId) : ''}
        onSelect={onSelectOrder}
        placeholder="Pilih Order..."
        searchPlaceholder="Cari Order..."
        clearable
        onToggle={onToggleDropdown}
      />
    )}

    <View style={styles.buttonRow}>
      <Button
        title="Batal"
        variant="outline"
        onPress={onCancel}
        style={styles.halfBtn}
      />
      <Button
        title="Cari"
        onPress={onSearch}
        isLoading={loadingOrderDetail}
        disabled={!selectedOrderId || loadingOrders || loadingOrderDetail}
        style={styles.halfBtn}
      />
    </View>
  </ScrollView>
);

const styles = StyleSheet.create({
  scrollContent: { padding: 20, paddingBottom: 40 },
  filterSection: { marginBottom: 12 },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `${colors.textMuted}50`,
    backgroundColor: colors.surface,
  },
  filterChipSelected: {
    borderColor: colors.orange,
    backgroundColor: `${colors.orange}18`,
  },
  filterChipText: { fontSize: 13, color: colors.textSecondary },
  filterChipTextSelected: { color: colors.orange, fontWeight: '700' },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  halfBtn: { flex: 1, paddingVertical: 12 },
  loadingField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textMuted,
  },
});

export default StockOutSelectOrder;

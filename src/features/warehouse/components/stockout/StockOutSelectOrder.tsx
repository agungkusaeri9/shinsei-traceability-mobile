import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  Keyboard,
  Platform,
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
  loadingMoreOrders: boolean;
  hasMoreOrders: boolean;
  loadMoreOrdersFailed: boolean;
  orderSearch: string;
  onOrderSearchChange: (value: string) => void;
  onLoadMoreOrders: () => void;
  orderStatuses: StockOutOrderStatus[];
  onToggleOrderStatus: (status: StockOutOrderStatus) => void;
  orderOptions: DropdownOption[];
  selectedOrderNumbers: string[];
  onSelectOrders: (orderNumbers: string[]) => void;
  onSearch: () => void;
  loadingOrderDetail: boolean;
  onCancel: () => void;
};

/** Stock Out step 1: pick a Work Order and search its detail. */
const StockOutSelectOrder: React.FC<Props> = ({
  refreshing,
  onRefresh,
  loadingOrders,
  loadingMoreOrders,
  hasMoreOrders,
  loadMoreOrdersFailed,
  orderSearch,
  onOrderSearchChange,
  onLoadMoreOrders,
  orderStatuses,
  onToggleOrderStatus,
  orderOptions,
  selectedOrderNumbers,
  onSelectOrders,
  onSearch,
  loadingOrderDetail,
  onCancel,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hideActions, setHideActions] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setHideActions(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setHideActions(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const handleDropdownToggle = (open: boolean) => {
    setDropdownOpen(open);
    if (!open) {
      if (!Keyboard.isVisible()) setHideActions(false);
      Keyboard.dismiss();
    }
  };
  const searchAboveKeyboard = dropdownOpen && hideActions;
  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[colors.orange]}
      tintColor={colors.orange}
    />
  );
  // Keep the Android refresh wrapper mounted so opening the dropdown preserves its state.
  const outerRefreshControl = React.cloneElement(refreshControl, {
    enabled: !dropdownOpen,
  });
  const canLoadMore =
    hasMoreOrders && !loadingOrders && !loadingOrderDetail && !loadingMoreOrders;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={dropdownOpen && styles.expandedContent}
        scrollEnabled={!dropdownOpen}
        keyboardShouldPersistTaps="always"
        refreshControl={outerRefreshControl}
      >
        <InfoBanner
          icon={<Factory color={colors.orange} size={16} />}
          text="Pilih Order untuk memulai proses stock out"
          bgColor={`${colors.orange}12`}
          compact
        />
        <View
          style={[styles.filterSection, searchAboveKeyboard && styles.hidden]}
        >
          <Text style={styles.filterLabel}>Status</Text>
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

        <InlineDropdown
          options={loadingOrders ? [] : orderOptions}
          selectedValues={selectedOrderNumbers}
          onSelectMany={onSelectOrders}
          onToggle={handleDropdownToggle}
          onSearchFocus={() => setHideActions(true)}
          onSearchChange={onOrderSearchChange}
          remoteSearch
          listKey={JSON.stringify([orderStatuses, orderSearch])}
          onEndReached={
            canLoadMore && !loadMoreOrdersFailed ? onLoadMoreOrders : undefined
          }
          listFooter={
            loadingMoreOrders ? (
              <ActivityIndicator
                style={styles.listFooter}
                color={colors.orange}
                accessibilityLabel="Memuat order berikutnya"
              />
            ) : canLoadMore ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={onLoadMoreOrders}
                style={styles.listFooter}
              >
                <Text style={styles.listFooterText}>
                  {loadMoreOrdersFailed ? 'Coba lagi' : 'Muat order berikutnya'}
                </Text>
              </TouchableOpacity>
            ) : null
          }
          hideTriggerWhileOpen={searchAboveKeyboard}
          placeholder={loadingOrders ? 'Memuat order...' : 'Pilih Order...'}
          searchPlaceholder="Cari order atau customer"
          emptyMessage={
            orderStatuses.length === 0
              ? 'Aktifkan status untuk melihat order.'
              : loadingOrders
              ? 'Memuat order...'
              : 'Order tidak ditemukan.'
          }
          refreshControl={dropdownOpen ? refreshControl : undefined}
          disabled={loadingOrderDetail}
          clearable
          compact
        />
      </ScrollView>

      {!hideActions && (
        <View style={styles.buttonRow}>
          <Button
            title="Batal"
            variant="outline"
            onPress={onCancel}
            disabled={loadingOrderDetail}
            style={styles.halfBtn}
          />
          <Button
            title="Cari"
            onPress={onSearch}
            isLoading={loadingOrderDetail}
            disabled={
              selectedOrderNumbers.length === 0 ||
              loadingOrders ||
              loadingOrderDetail
            }
            style={styles.halfBtn}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 4 },
  content: { flex: 1 },
  expandedContent: { flex: 1, paddingBottom: 2 },
  hidden: { display: 'none' },
  filterSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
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
  filterChipTextSelected: { color: colors.headerWarehouse, fontWeight: '700' },
  listFooter: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  listFooterText: { color: colors.textSecondary, fontSize: 13 },
  buttonRow: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
  halfBtn: { flex: 1, minHeight: 44, paddingVertical: 8 },
});

export default StockOutSelectOrder;

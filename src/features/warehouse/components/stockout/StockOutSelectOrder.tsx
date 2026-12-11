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

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  loadingOrderLots: boolean;
  loadingMoreOrderLots: boolean;
  hasMoreOrderLots: boolean;
  loadMoreOrderLotsFailed: boolean;
  orderLotSearch: string;
  onOrderLotSearchChange: (value: string) => void;
  onLoadMoreOrderLots: () => void;
  orderLotOptions: DropdownOption[];
  selectedLotNumbers: string[];
  onSelectOrderLots: (lotNumbers: string[]) => void;
  onSearch: () => void;
  loadingOrderDetail: boolean;
  onCancel: () => void;
};

/** Stock Out step 1: pick one or more lot numbers and search their detail. */
const StockOutSelectOrder: React.FC<Props> = ({
  refreshing,
  onRefresh,
  loadingOrderLots,
  loadingMoreOrderLots,
  hasMoreOrderLots,
  loadMoreOrderLotsFailed,
  orderLotSearch,
  onOrderLotSearchChange,
  onLoadMoreOrderLots,
  orderLotOptions,
  selectedLotNumbers,
  onSelectOrderLots,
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
    hasMoreOrderLots &&
    !loadingOrderLots &&
    !loadingOrderDetail &&
    !loadingMoreOrderLots;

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
          text="Pilih Lot Number untuk memulai proses stock out"
          bgColor={`${colors.orange}12`}
          compact
        />

        <InlineDropdown
          options={loadingOrderLots ? [] : orderLotOptions}
          selectedValues={selectedLotNumbers}
          onSelectMany={onSelectOrderLots}
          selectedCountLabel="Lot Number"
          onToggle={handleDropdownToggle}
          onSearchFocus={() => setHideActions(true)}
          onSearchChange={onOrderLotSearchChange}
          remoteSearch
          listKey={orderLotSearch}
          onEndReached={
            canLoadMore && !loadMoreOrderLotsFailed
              ? onLoadMoreOrderLots
              : undefined
          }
          listFooter={
            loadingMoreOrderLots ? (
              <ActivityIndicator
                style={styles.listFooter}
                color={colors.orange}
                accessibilityLabel="Memuat lot berikutnya"
              />
            ) : canLoadMore ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={onLoadMoreOrderLots}
                style={styles.listFooter}
              >
                <Text style={styles.listFooterText}>
                  {loadMoreOrderLotsFailed
                    ? 'Coba lagi'
                    : 'Muat lot berikutnya'}
                </Text>
              </TouchableOpacity>
            ) : null
          }
          hideTriggerWhileOpen={searchAboveKeyboard}
          placeholder={
            loadingOrderLots ? 'Memuat lot...' : 'Pilih Lot Number...'
          }
          searchPlaceholder="Cari lot number"
          emptyMessage={
            loadingOrderLots ? 'Memuat lot...' : 'Lot Number tidak ditemukan.'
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
              selectedLotNumbers.length === 0 ||
              loadingOrderLots ||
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
  listFooter: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  listFooterText: { color: colors.textSecondary, fontSize: 13 },
  buttonRow: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
  halfBtn: { flex: 1, minHeight: 44, paddingVertical: 8 },
});

export default StockOutSelectOrder;

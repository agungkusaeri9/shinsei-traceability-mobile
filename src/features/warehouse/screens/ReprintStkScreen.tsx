import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckCircle2,
  MapPin,
  Package,
  Printer,
  Search,
  X,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { WarehouseStackParamList } from '../../../types';
import { colors, shadows } from '../../../theme';
import WarehouseHeader from '../components/WarehouseHeader';
import InfoBanner from '../components/InfoBanner';
import PartFilterDropdown from '../components/partAcceptance/PartFilterDropdown';
import { useReprintStkFlow } from '../hooks/useReprintStkFlow';
import { getReprintRack } from '../services/reprintStkService';
import type { ReprintStkItem } from '../types';

type Props = {
  navigation: NativeStackNavigationProp<WarehouseStackParamList, 'ReprintStk'>;
};

const ReprintStkScreen: React.FC<Props> = ({ navigation }) => {
  const flow = useReprintStkFlow();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const canSubmit = Boolean(
    flow.selectedItem &&
      flow.printerConfig?.ip &&
      getReprintRack(flow.selectedItem),
  );

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ReprintStkItem }) => {
      const selected = flow.selectedItem?.id === item.id;
      const rack = getReprintRack(item);

      return (
        <TouchableOpacity
          activeOpacity={0.75}
          accessibilityRole="radio"
          accessibilityState={{ checked: selected }}
          onPress={() => flow.handleSelectItem(item)}
          style={[styles.stkCard, selected && styles.stkCardSelected]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.stkTitleRow}>
              <Package
                color={selected ? colors.orange : colors.primary}
                size={19}
              />
              <Text style={styles.stkNumber}>{item.stkNumber}</Text>
            </View>
            {selected && <CheckCircle2 color={colors.success} size={21} />}
          </View>

          <Text style={styles.stkMeta} numberOfLines={1}>
            {item.part.partNumber || '-'} · {item.part.inventoryCode || '-'} ·{' '}
            {item.quantity.toLocaleString()} pcs
          </Text>
          <View style={styles.locationRow}>
            <MapPin color={colors.textMuted} size={14} />
            <Text style={styles.locationText}>
              {rack || 'Lokasi tidak tersedia'}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [flow],
  );

  const listHeader = (
    <View>
      <InfoBanner
        icon={<Printer color={colors.purple} size={20} />}
        text="Pilih area dan satu STK yang akan dicetak ulang."
        bgColor={`${colors.purple}12`}
      />
      <View style={styles.filterSection}>
        <PartFilterDropdown
          label="Area Warehouse *"
          options={flow.areas}
          selectedId={flow.selectedAreaId}
          onSelect={flow.handleSelectArea}
          placeholder="Pilih Area *"
          searchPlaceholder="Cari area..."
          emptyText="Area tidak ditemukan"
          open={flow.showAreaDropdown}
          onToggle={() => flow.setShowAreaDropdown(value => !value)}
          required
        />
        <View style={styles.searchContainer}>
          <Search color={colors.textMuted} size={18} />
          <TextInput
            accessibilityLabel="Cari STK"
            style={styles.searchInput}
            value={flow.search}
            onChangeText={flow.setSearch}
            placeholder="Cari STK Number..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
          />
          {flow.search.length > 0 && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              onPress={() => flow.setSearch('')}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <X color={colors.textMuted} size={18} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.printerStatus}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: flow.printerConfig?.ip
                  ? colors.success
                  : colors.warning,
              },
            ]}
          />
          <Text style={styles.printerText}>
            {flow.printerConfig?.ip
              ? `Printer: ${flow.printerConfig.ip}`
              : 'Konfigurasi printer belum tersedia'}
          </Text>
        </View>
      </View>
      <Text style={styles.sectionTitle}>Daftar STK</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <WarehouseHeader
        title="Reprint STK"
        subtitle="Cetak ulang label STK"
        icon={<Printer color={colors.purple} size={18} />}
        iconBgColor={`${colors.purple}25`}
        onBack={() => navigation.goBack()}
      />

      <FlatList
        data={flow.items}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          flow.isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator color={colors.orange} size="large" />
              <Text style={styles.stateText}>Memuat daftar STK...</Text>
            </View>
          ) : (
            <View style={styles.stateContainer}>
              <Package color={colors.textMuted} size={34} />
              <Text style={styles.emptyTitle}>STK tidak ditemukan</Text>
              <Text style={styles.stateText}>
                Tidak ada STK Acceptance untuk area ini.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          flow.isLoadingMore ? (
            <ActivityIndicator
              style={styles.footerLoader}
              color={colors.orange}
            />
          ) : null
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={flow.isRefreshing}
            onRefresh={flow.handleRefresh}
            colors={[colors.orange]}
            tintColor={colors.orange}
          />
        }
        onEndReached={flow.handleLoadMore}
        onEndReachedThreshold={0.35}
      />

      {!isKeyboardVisible && (
        <View style={styles.submitBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.submitButton,
              !canSubmit && styles.submitButtonDisabled,
            ]}
            disabled={!canSubmit || flow.isSubmitting}
            onPress={flow.handleSubmit}
          >
            {flow.isSubmitting ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <>
                <Printer color={colors.textInverse} size={19} />
                <Text style={styles.submitText}>
                  {flow.selectedItem
                    ? `Reprint ${flow.selectedItem.stkNumber}`
                    : 'Pilih STK untuk Reprint'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 108, flexGrow: 1 },
  filterSection: { marginBottom: 18 },
  searchContainer: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${colors.textMuted}30`,
    ...shadows.sm,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  printerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
    paddingHorizontal: 4,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 7 },
  printerText: { fontSize: 12, color: colors.textSecondary },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  stkCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...shadows.sm,
  },
  stkCardSelected: {
    borderColor: colors.orange,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  stkTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stkNumber: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  stkMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 5,
  },
  locationText: { fontSize: 11, color: colors.textMuted },
  stateContainer: { alignItems: 'center', paddingVertical: 42 },
  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  stateText: {
    marginTop: 7,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footerLoader: { paddingVertical: 18 },
  submitBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.md,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitText: { color: colors.textInverse, fontSize: 14, fontWeight: '700' },
});

export default ReprintStkScreen;

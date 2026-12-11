import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TextInput,
  Pressable,
} from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Search,
  X,
} from 'lucide-react-native';
import { colors } from '../../../../theme';
import Button from '../../../../components/Button';
import StkScanProgress from '../StkScanProgress';
import type {
  AvailablePart,
  FinishPart,
  MissingPart,
  StockOutOrderDetail,
} from '../../types';

type Props = {
  parts: AvailablePart[];
  finishPartOrders: Pick<StockOutOrderDetail, 'orderNumber' | 'finishParts'>[];
  scannedStkNumbers: Set<string>;
  scannedCount: number;
  availableCount: number;
  missingParts: MissingPart[];
  isSubmitting: boolean;
  pendingCount: number;
  onSubmit: () => void;
  onCancel: () => void;
};

type ScanTab = 'pending' | 'scanned' | 'missing' | 'finished';

type ScanListRow =
  | { key: string; type: 'stk'; stkNumber: string }
  | { key: string; type: 'missing'; part: MissingPart }
  | {
      key: string;
      type: 'finished';
      orderNumber: string;
      partNumber: string;
      stkCount: number;
      expanded: boolean;
    }
  | {
      key: string;
      type: 'group';
      partNumber: string;
      scanned: number;
      total: number;
      singleStk?: string;
      expanded: boolean;
    };

const listAnchor = { minIndexForVisible: 0 };

const StockOutScanningList: React.FC<Props> = ({
  parts,
  finishPartOrders,
  scannedStkNumbers,
  scannedCount,
  availableCount,
  missingParts,
  isSubmitting,
  pendingCount,
  onSubmit,
  onCancel,
}) => {
  const [activeTab, setActiveTab] = useState<ScanTab>('pending');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const query = search.trim().toLowerCase();

  const groups = useMemo(() => {
    const byPart = new Map<string, AvailablePart[]>();
    for (const part of parts) {
      const group = byPart.get(part.partNumber);
      if (group) group.push(part);
      else byPart.set(part.partNumber, [part]);
    }
    return Array.from(byPart.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [parts]);

  const finishedOrders = useMemo(
    () =>
      finishPartOrders.map(({ orderNumber, finishParts }) => {
        const groupsByPart = new Map<string, FinishPart[]>();
        let stkCount = 0;
        for (const part of finishParts ?? []) {
          const group = groupsByPart.get(part.partNumber);
          if (group) group.push(part);
          else groupsByPart.set(part.partNumber, [part]);
          stkCount += part.stkCount;
        }
        return { orderNumber, groupsByPart, stkCount };
      }),
    [finishPartOrders],
  );

  const rows = useMemo<ScanListRow[]>(() => {
    if (activeTab === 'missing') {
      return missingParts
        .filter(part => part.partNumber.toLowerCase().includes(query))
        .map(part => ({
          key: `missing-${part.partId}`,
          type: 'missing',
          part,
        }));
    }

    if (activeTab === 'finished') {
      const result: ScanListRow[] = [];
      for (const { orderNumber, groupsByPart } of finishedOrders) {
        for (const [partNumber, partsInGroup] of groupsByPart) {
          const partMatches = partNumber.toLowerCase().includes(query);
          const matches = partsInGroup.filter(
            part => partMatches || part.stkNumber.toLowerCase().includes(query),
          );
          if (matches.length === 0) continue;

          const key = JSON.stringify(['finished', orderNumber, partNumber]);
          const expanded = Boolean(query) || expandedGroups.has(key);
          result.push({
            key,
            type: 'finished',
            orderNumber,
            partNumber,
            stkCount: partsInGroup.reduce(
              (total, part) => total + part.stkCount,
              0,
            ),
            expanded,
          });
          if (expanded) {
            for (const { stkNumber, partId } of matches) {
              result.push({
                key: JSON.stringify([key, stkNumber, partId]),
                type: 'stk',
                stkNumber,
              });
            }
          }
        }
      }
      return result;
    }

    const showScanned = activeTab === 'scanned';
    const result: ScanListRow[] = [];
    for (const [partNumber, stks] of groups) {
      const partMatches = partNumber.toLowerCase().includes(query);
      const matchingStks = stks.filter(
        part =>
          scannedStkNumbers.has(part.stkNumber) === showScanned &&
          (partMatches || part.stkNumber.toLowerCase().includes(query)),
      );
      if (matchingStks.length === 0) continue;

      const singleStk = stks.length === 1 ? stks[0].stkNumber : undefined;
      const expanded =
        !singleStk && (Boolean(query) || expandedGroups.has(partNumber));
      result.push({
        key: `part-${partNumber}`,
        type: 'group',
        partNumber,
        scanned: stks.filter(part => scannedStkNumbers.has(part.stkNumber))
          .length,
        total: stks.length,
        singleStk,
        expanded,
      });
      if (expanded) {
        for (const { stkNumber } of matchingStks) {
          result.push({ key: `stk-${stkNumber}`, type: 'stk', stkNumber });
        }
      }
    }
    return result;
  }, [
    activeTab,
    expandedGroups,
    finishedOrders,
    groups,
    missingParts,
    query,
    scannedStkNumbers,
  ]);

  const tabs: { id: ScanTab; label: string; count: number }[] = [
    {
      id: 'pending',
      label: 'Belum scan',
      count: availableCount - scannedCount,
    },
    { id: 'scanned', label: 'Sudah scan', count: scannedCount },
    { id: 'missing', label: 'Stok kurang', count: missingParts.length },
    {
      id: 'finished',
      label: 'Finish Part',
      count: finishedOrders.reduce((total, order) => total + order.stkCount, 0),
    },
  ];
  const emptyMessage = {
    pending: 'Semua STK tersedia sudah di-scan.',
    scanned: 'Belum ada STK yang berhasil di-scan.',
    missing: 'Tidak ada kekurangan stok.',
    finished: 'Belum ada part yang sudah diproses.',
  }[activeTab];

  const toggleGroup = (key: string) => {
    setExpandedGroups(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderRow = ({ item }: { item: ScanListRow }) => {
    if (item.type === 'missing') {
      return (
        <View style={styles.card}>
          <AlertCircle color={colors.warning} size={18} />
          <View style={styles.rowDetails}>
            <Text style={styles.partNumber}>{item.part.partNumber}</Text>
            <Text style={styles.rowMeta}>Qty kurang: {item.part.stkCount}</Text>
          </View>
        </View>
      );
    }

    if (item.type === 'finished') {
      const Chevron = item.expanded ? ChevronDown : ChevronRight;
      return (
        <Pressable
          style={styles.card}
          accessibilityRole="button"
          accessibilityLabel={`${item.partNumber}, Order ${item.orderNumber}, ${item.stkCount} STK diproses`}
          accessibilityState={{ expanded: item.expanded }}
          disabled={Boolean(query)}
          onPress={() => toggleGroup(item.key)}
        >
          <CheckCircle2 color={colors.success} size={18} />
          <View style={styles.rowDetails}>
            <Text style={styles.partNumber}>{item.partNumber}</Text>
            <Text style={styles.rowMeta}>Order: {item.orderNumber}</Text>
          </View>
          <Text style={[styles.count, styles.complete]}>
            {item.stkCount} STK
          </Text>
          <Chevron color={colors.textMuted} size={18} />
        </Pressable>
      );
    }

    const isProcessed = activeTab === 'scanned' || activeTab === 'finished';
    const StatusIcon = isProcessed ? CheckCircle2 : Circle;
    const statusColor = isProcessed ? colors.success : colors.textMuted;
    if (item.type === 'stk') {
      return (
        <View style={styles.stkRow}>
          <StatusIcon color={statusColor} size={16} />
          <Text style={styles.stkNumber}>{item.stkNumber}</Text>
        </View>
      );
    }

    const content = (
      <>
        {item.singleStk && <StatusIcon color={statusColor} size={18} />}
        <View style={styles.rowDetails}>
          <Text style={styles.partNumber}>{item.partNumber}</Text>
          {item.singleStk && (
            <Text style={styles.rowMeta}>{item.singleStk}</Text>
          )}
        </View>
        <Text
          style={[styles.count, item.scanned === item.total && styles.complete]}
        >
          {item.scanned}/{item.total}
        </Text>
      </>
    );
    if (item.singleStk) return <View style={styles.card}>{content}</View>;

    const Chevron = item.expanded ? ChevronDown : ChevronRight;
    return (
      <Pressable
        style={styles.card}
        accessibilityRole="button"
        accessibilityLabel={`${item.partNumber}, ${item.scanned} dari ${item.total} STK di-scan`}
        accessibilityState={{ expanded: item.expanded }}
        disabled={Boolean(query)}
        onPress={() => toggleGroup(item.partNumber)}
      >
        {content}
        <Chevron color={colors.textMuted} size={18} />
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <View style={styles.toolbar}>
          {searchOpen ? (
            <View style={styles.search}>
              <Search color={colors.textMuted} size={18} />
              <TextInput
                accessibilityLabel="Cari STK atau Part Number"
                placeholder="Cari STK atau Part Number"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup pencarian"
                style={styles.iconButton}
                onPress={() => {
                  setSearch('');
                  setSearchOpen(false);
                }}
              >
                <X color={colors.textSecondary} size={18} />
              </Pressable>
            </View>
          ) : (
            <>
              <StkScanProgress
                scanned={scannedCount}
                total={availableCount}
                compact
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Buka pencarian STK"
                style={styles.searchButton}
                onPress={() => setSearchOpen(true)}
              >
                <Search color={colors.primary} size={18} />
              </Pressable>
            </>
          )}
        </View>
        <View style={styles.tabs} accessibilityRole="tablist">
          {tabs.map(({ id, label, count }) => {
            const selected = activeTab === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.tab, selected && styles.tabActive]}
                onPress={() => setActiveTab(id)}
              >
                <Text
                  style={[styles.tabText, selected && styles.tabTextActive]}
                >
                  {label}
                </Text>
                <Text
                  style={[styles.tabCount, selected && styles.tabTextActive]}
                >
                  {count}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        key={activeTab}
        data={rows}
        keyExtractor={item => item.key}
        keyboardShouldPersistTaps="handled"
        maintainVisibleContentPosition={listAnchor}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.stkListContent}
        renderItem={renderRow}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {query ? 'Hasil pencarian kosong di tab ini.' : emptyMessage}
          </Text>
        }
      />

      <View style={styles.bottomBar}>
        <Button
          title="Batal"
          variant="outline"
          onPress={onCancel}
          disabled={isSubmitting}
          style={styles.bottomBtn}
        />
        <Button
          title={`Finish (${scannedCount}/${availableCount})`}
          onPress={onSubmit}
          isLoading={isSubmitting}
          disabled={isSubmitting || pendingCount > 0 || scannedCount === 0}
          style={styles.bottomBtn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filters: { paddingHorizontal: 12, paddingTop: 6, gap: 6 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButton: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    gap: 8,
    borderRadius: 10,
    paddingLeft: 10,
    borderWidth: 1,
    borderColor: `${colors.textMuted}30`,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 8,
    color: colors.textPrimary,
    fontSize: 14,
  },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.textMuted}25`,
    backgroundColor: colors.surface,
  },
  tabActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}12`,
  },
  tabText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  tabCount: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  tabTextActive: { color: colors.primary },
  stkListContent: { paddingHorizontal: 12, paddingVertical: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${colors.textMuted}25`,
    backgroundColor: colors.surface,
  },
  rowDetails: { flex: 1 },
  partNumber: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  rowMeta: { marginTop: 3, fontSize: 12, color: colors.textSecondary },
  count: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  complete: { color: colors.success },
  stkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
    marginBottom: 6,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  stkNumber: { flex: 1, fontSize: 13, color: colors.textPrimary },
  empty: {
    padding: 16,
    textAlign: 'center',
    color: colors.textSecondary,
  },

  // Bottom Bar
  bottomBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: `${colors.textMuted}15`,
  },
  bottomBtn: { flex: 1, minHeight: 44, justifyContent: 'center' },
});

export default StockOutScanningList;

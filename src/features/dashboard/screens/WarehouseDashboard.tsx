import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  PackageSearch,
  Printer,
} from 'lucide-react-native';

import { colors } from '../../../theme';
import DashboardHeader from '../components/DashboardHeader';
import QuickActionCard from '../components/QuickActionCard';
import {
  getWarehouseSummary,
  getRecentAcceptances,
} from '../services/dashboardService';
import type {
  RecentAcceptanceItem,
  WarehouseSummaryData,
} from '../types';
import { WarehouseSummaryWidget } from '../components/WarehouseSummaryWidget';
import { RecentAcceptancesWidget } from '../components/RecentAcceptancesWidget';
import {
  SummaryWidgetSkeleton,
  RecentAcceptancesSkeleton,
  QuickActionsSkeleton,
} from '../../../components/Skeleton';
import { navigateToCheckStk } from '../../../navigation/navigationHelpers';

type Props = {
  navigation: any;
  showCustomHeader?: boolean;
};

const navigateToWarehouseScreen = (navigation: any, screen: string) => {
  if (!navigation || typeof navigation.navigate !== 'function') return;

  // 1. Check if target screen exists directly in current navigator or any parent navigator
  let currentNav = navigation;
  while (currentNav) {
    const state = currentNav.getState?.();
    const routeNames: string[] = state?.routeNames || [];
    if (routeNames.includes(screen)) {
      currentNav.navigate(screen);
      return;
    }
    currentNav = currentNav.getParent?.();
  }

  // 2. Fallback: Check if 'Warehouse' tab exists in any parent navigator
  currentNav = navigation;
  while (currentNav) {
    const state = currentNav.getState?.();
    const routeNames: string[] = state?.routeNames || [];
    if (routeNames.includes('Warehouse')) {
      currentNav.navigate('Warehouse', { initial: false, screen });
      return;
    }
    currentNav = currentNav.getParent?.();
  }

  // 3. Final fallback
  try {
    navigation.navigate(screen);
  } catch (err) {
    console.warn('navigateToWarehouseScreen failed for:', screen, err);
  }
};

const WarehouseDashboard: React.FC<Props> = ({
  navigation,
  showCustomHeader = false,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [whSummary, setWhSummary] = useState<WarehouseSummaryData | null>(null);
  const [recentAcceptances, setRecentAcceptances] = useState<RecentAcceptanceItem[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [summaryRes, acceptancesRes] = await Promise.all([
        getWarehouseSummary(),
        getRecentAcceptances(),
      ]);
      setWhSummary(summaryRes);
      setRecentAcceptances(acceptancesRes);
    } catch (e) {
      console.log('Error loading warehouse dashboard data:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const renderHeader = () => (
    <View>
      {/* ── Quick Actions ────────────────────────────── */}
      {loading ? (
        <QuickActionsSkeleton />
      ) : (
        <>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.statsRow}>
            <QuickActionCard
              title="Part Acceptance"
              color={colors.primary}
              icon={<ClipboardCheck color={colors.primary} size={22} />}
              onPress={() =>
                navigateToWarehouseScreen(navigation, 'PartAcceptance')
              }
            />

            <QuickActionCard
              title="Stock In"
              color={colors.success}
              icon={<ArrowDownToLine color={colors.success} size={22} />}
              onPress={() =>
                navigateToWarehouseScreen(navigation, 'StockIn')
              }
            />

            <QuickActionCard
              title="Stock Out"
              color={colors.orange}
              icon={<ArrowUpFromLine color={colors.orange} size={22} />}
              onPress={() =>
                navigateToWarehouseScreen(navigation, 'StockOut')
              }
            />
          </View>
          <View style={styles.statsRow}>
            <QuickActionCard
              title="Check STK"
              color={colors.primary}
              icon={<PackageSearch color={colors.primary} size={22} />}
              onPress={() => navigateToCheckStk(navigation)}
            />
            <QuickActionCard
              title="Reprint STK"
              color={colors.purple}
              icon={<Printer color={colors.purple} size={22} />}
              onPress={() =>
                navigateToWarehouseScreen(navigation, 'ReprintStk')
              }
            />
          </View>
        </>
      )}

      {/* ── Real API Warehouse Summary Widget ────────────────────────────── */}
      {loading ? <SummaryWidgetSkeleton /> : whSummary && <WarehouseSummaryWidget data={whSummary} />}


      {/* {!showCustomHeader && (
        <View style={styles.statsRow}>
          <QuickActionCard
            title="Profile"
            color={colors.purple}
            icon={<TrendingUp color={colors.purple} size={22} />}
            onPress={() => navigation.navigate('Profile')}
          />
        </View>
      )} */}

      {/* ── Recent Acceptances (Real API Data) ──────────────────────────── */}
      {loading ? <RecentAcceptancesSkeleton /> : <RecentAcceptancesWidget data={recentAcceptances} />}
    </View>
  );

  return (
    <View style={styles.container}>
      {!showCustomHeader && (
        <DashboardHeader
          variant="warehouse"
          onProfilePress={() => navigation.navigate('Profile')}
        />
      )}

      <FlatList
        data={[]}
        renderItem={null}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 20, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
    marginTop: 8,
  },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
});

export default WarehouseDashboard;

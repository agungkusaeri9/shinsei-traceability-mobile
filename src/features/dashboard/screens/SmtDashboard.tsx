import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import {
  ClipboardList,
  ArrowLeftRight,
  CheckCircle2,
  Cpu,
  Layers,
  PackageCheck,
  PackageSearch,
  ListChecks,
} from 'lucide-react-native';

import { colors } from '../../../theme';
import DashboardHeader from '../components/DashboardHeader';
import DashboardCard from '../components/DashboardCard';
import QuickActionCard from '../components/QuickActionCard';
import ActivityItem, { Activity } from '../components/ActivityItem';
import { navigateToCheckStk } from '../../../navigation/navigationHelpers';
import { smtProcessColors } from '../../smt/constants/processColors';

type Props = {
  navigation: any;
  showCustomHeader?: boolean;
};

const mockActivities: Activity[] = [
  {
    id: '1',
    title: 'Part Register Selesai',
    description: 'LOT20260709001 - 5 part batch ter-register',
    time: '10 menit lalu',
    type: 'done',
  },
  {
    id: '2',
    title: 'Part Changing',
    description: 'PCB-001 Face B - Part batch #164268 diubah',
    time: '30 menit lalu',
    type: 'order',
  },
  {
    id: '3',
    title: 'Produksi Selesai',
    description: 'Order #485 - Denso MFG Indonesia selesai',
    time: '2 jam lalu',
    type: 'shipment',
  },
];

const ActivitySeparator = () => <View style={styles.separator} />;

const navigateToSmtScreen = (navigation: any, screen: string) => {
  if (!navigation || typeof navigation.navigate !== 'function') return;

  // 1. Check if the target screen exists directly in current navigator or any parent navigator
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

  // 2. Fallback: Check if 'SMT' tab exists in any parent navigator
  currentNav = navigation;
  while (currentNav) {
    const state = currentNav.getState?.();
    const routeNames: string[] = state?.routeNames || [];
    if (routeNames.includes('SMT')) {
      currentNav.navigate('SMT', { initial: false, screen });
      return;
    }
    currentNav = currentNav.getParent?.();
  }

  // 3. Final fallback
  try {
    navigation.navigate(screen);
  } catch (err) {
    console.warn('navigateToSmtScreen failed for:', screen, err);
  }
};

const SmtDashboard: React.FC<Props> = ({
  navigation,
  showCustomHeader = false,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  }, []);

  const renderHeader = () => (
    <View>

      {/* ── Quick Actions ─────────────────────────────── */}
      <Text style={[styles.sectionTitle, styles.sectionGap]}>
        Quick Actions
      </Text>
      <View style={styles.statsRow}>
        <QuickActionCard
          title="Acceptance"
          color={smtProcessColors.acceptance.accent}
          icon={<PackageCheck color={smtProcessColors.acceptance.accent} size={22} />}
          onPress={() => navigateToSmtScreen(navigation, 'SmtAcceptance')}
        />
        <QuickActionCard
          title="Part Register"
          color={smtProcessColors.register.accent}
          icon={<ClipboardList color={smtProcessColors.register.accent} size={22} />}
          onPress={() => navigateToSmtScreen(navigation, 'PartRegister')}
        />
      </View>
      <View style={styles.statsRow}>
        <QuickActionCard
          title="Part Changing"
          color={smtProcessColors.changing.accent}
          icon={<ArrowLeftRight color={smtProcessColors.changing.accent} size={22} />}
          onPress={() => navigateToSmtScreen(navigation, 'PartChanging')}
        />
        <QuickActionCard
          title="Finish"
          color={smtProcessColors.finish.accent}
          icon={<CheckCircle2 color={smtProcessColors.finish.accent} size={22} />}
          onPress={() => navigateToSmtScreen(navigation, 'Finish')}
        />
      </View>
      <View style={styles.statsRow}>
        <QuickActionCard
          title="Confirm Part"
          color={smtProcessColors.confirmPart.accent}
          icon={
            <ListChecks
              color={smtProcessColors.confirmPart.accent}
              size={22}
            />
          }
          onPress={() => navigateToSmtScreen(navigation, 'ConfirmPart')}
        />
        <QuickActionCard
          title="Check STK"
          color={colors.primary}
          icon={<PackageSearch color={colors.primary} size={22} />}
          onPress={() => navigateToCheckStk(navigation)}
        />
      </View>
      {!showCustomHeader && (
        <View style={styles.statsRow}>
          <QuickActionCard
            title="Profile"
            color={colors.purple}
            icon={<Layers color={colors.purple} size={22} />}
            onPress={() => navigation.navigate('Profile')}
          />
        </View>
      )}

      {/* ── SMT Stats ──────────────────────────────────── */}
      <Text style={styles.sectionTitle}>Ringkasan SMT</Text>
      <View style={styles.statsRow}>
        <DashboardCard
          title="Total Register"
          value="48"
          color={smtProcessColors.register.accent}
          icon={<ClipboardList color={smtProcessColors.register.accent} size={20} />}
          style={styles.cardHalf}
        />
        <DashboardCard
          title="Part Changes"
          value="5"
          color={smtProcessColors.changing.accent}
          icon={<ArrowLeftRight color={smtProcessColors.changing.accent} size={20} />}
          style={styles.cardHalf}
        />
      </View>
      <View style={styles.statsRow}>
        <DashboardCard
          title="Selesai Hari Ini"
          value="12"
          color={smtProcessColors.finish.accent}
          icon={<CheckCircle2 color={smtProcessColors.finish.accent} size={20} />}
          style={styles.cardHalf}
        />
        <DashboardCard
          title="Dalam Proses"
          value="3"
          color={colors.warning}
          icon={<Cpu color={colors.warning} size={20} />}
          style={styles.cardHalf}
        />
      </View>



      {/* ── Recent Activity ───────────────────────────── */}
      <Text style={[styles.sectionTitle, styles.sectionGap]}>
        Aktivitas Terkini
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {!showCustomHeader && (
        <DashboardHeader
          variant="smt"
          onProfilePress={() => navigation.navigate('Profile')}
        />
      )}

      <FlatList
        data={mockActivities}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <ActivityItem activity={item} />}
        ListHeaderComponent={renderHeader}
        ItemSeparatorComponent={ActivitySeparator}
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
  sectionGap: { marginTop: 20 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  cardHalf: { flex: 1 },
  separator: { height: 12 },
});

export default SmtDashboard;

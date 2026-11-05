import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, pageHeaderLayout, shadows } from '../../../theme';
import { useAuth } from '../../../hooks/useAuth';

// ─── Variant config ───────────────────────────────────────────────────────────

type HeaderVariant = string;

const defaultHeaderConfig = {
  bg: colors.header,
  accent: colors.primary,
  label: 'User',
};

const headerConfig: Record<
  string,
  { bg: string; accent: string; label: string }
> = {
  admin: { bg: colors.header, accent: colors.primary, label: 'Admin' },
  superadmin: {
    bg: colors.headerAlt,
    accent: colors.indigo,
    label: 'Super Admin',
  },
  ppic: {
    bg: colors.headerAlt,
    accent: colors.indigo,
    label: 'PPIC',
  },
  wh: {
    bg: colors.headerWarehouse,
    accent: colors.orange,
    label: 'Warehouse',
  },
  smt: {
    bg: colors.primary,
    accent: colors.textInverse,
    label: 'SMT',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

interface DashboardHeaderProps {
  variant: HeaderVariant;
  onProfilePress: () => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  variant,
  onProfilePress,
}) => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { bg, accent, label } = headerConfig[variant] ?? defaultHeaderConfig;

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={bg} />

      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + pageHeaderLayout.topSpacing,
            backgroundColor: bg,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>Selamat datang,</Text>
          <View style={styles.identityRow}>
            <Text style={styles.username} numberOfLines={1}>
              {user?.name ?? 'User'}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: `${accent}30` }]}>
              <View style={[styles.roleDot, { backgroundColor: accent }]} />
              <Text style={[styles.roleText, { color: accent }]}>{label}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.7} onPress={onProfilePress}>
          <View style={[styles.avatar, { backgroundColor: accent }]}>
            <Text style={styles.avatarText}>
              {(user?.name?.[0] ?? 'U').toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: pageHeaderLayout.horizontalPadding,
    paddingBottom: pageHeaderLayout.bottomPadding,
    ...shadows.md,
  },
  headerLeft: { flex: 1 },
  greeting: { fontSize: 14, color: colors.textHeaderMuted },
  identityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 2,
  },
  username: {
    flexShrink: 1,
    fontSize: 20,
    fontWeight: '700',
    color: colors.textInverse,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  roleDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  roleText: { fontSize: 11, fontWeight: '700' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.textInverse },
});

export default DashboardHeader;

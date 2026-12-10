import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadows } from '../../../theme';

type Props = {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBgColor: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
  compact?: boolean;
};

const WarehouseHeader: React.FC<Props> = ({
  title,
  subtitle,
  icon,
  iconBgColor,
  onBack,
  rightSlot,
  compact = false,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.headerWarehouse}
      />
      <View
        style={[
          styles.header,
          compact && styles.compactHeader,
          { paddingTop: insets.top + (compact ? 4 : 12) },
        ]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={[styles.backBtn, compact && styles.compactBackBtn]}
          >
            <ChevronLeft color={colors.textInverse} size={24} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View
              style={[
                styles.headerIconBadge,
                compact && styles.compactIconBadge,
                { backgroundColor: iconBgColor },
              ]}
            >
              {icon}
            </View>
            <View>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.headerSubtitle}>{subtitle}</Text>
            </View>
          </View>

          {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.headerWarehouse,
    paddingBottom: 20,
    paddingHorizontal: 16,
    ...shadows.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactHeader: { paddingBottom: 4 },
  backBtn: { width: 34, height: 40, justifyContent: 'center' },
  compactBackBtn: { width: 44, minHeight: 44 },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.textInverse },
  compactIconBadge: { width: 32, height: 32 },
  headerSubtitle: { fontSize: 12, color: colors.textHeaderMuted },
  rightSlot: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    marginLeft: 8,
    width: 40,
  },
});

export default WarehouseHeader;

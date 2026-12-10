import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { colors, shadows } from '../../../../theme';

type Props = React.PropsWithChildren<{
  title: string;
  summary: string;
  icon: React.ReactNode;
  accent: string;
  initiallyExpanded?: boolean;
}>;

const StockOutCollapsibleSection: React.FC<Props> = ({
  title,
  summary,
  icon,
  accent,
  initiallyExpanded = false,
  children,
}) => {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${title}, ${summary}`}
        onPress={() => setExpanded(previous => !previous)}
        style={styles.header}
      >
        <View style={[styles.icon, { backgroundColor: `${accent}18` }]}>
          {icon}
        </View>
        <View style={styles.heading}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.summary}>{summary}</Text>
        </View>
        <Chevron color={colors.textSecondary} size={18} />
      </Pressable>
      {expanded && <View style={styles.content}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 12,
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  summary: { fontSize: 12, color: colors.textSecondary },
  content: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceVariant,
    paddingHorizontal: 14,
  },
});

export default StockOutCollapsibleSection;

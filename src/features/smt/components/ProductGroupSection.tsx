import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Package } from 'lucide-react-native';

import { colors, shadows } from '../../../theme';
import type { OrderLotProductGroup } from '../types';
import { smtProcessColors } from '../constants/processColors';

type Props = {
  group: OrderLotProductGroup;
  initiallyExpanded?: boolean;
};

const ProductGroupSection: React.FC<Props> = ({
  group,
  initiallyExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${group.code}, ${group.products.length} products`}
        onPress={() => setExpanded(current => !current)}
        style={styles.header}
      >
        <View style={styles.iconContainer}>
          <Package color={smtProcessColors.finish.accent} size={20} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.code}>{group.code}</Text>
          <Text style={styles.summary}>
            {group.customer.name} · {group.products.length} product
          </Text>
        </View>
        <Chevron color={colors.textSecondary} size={20} />
      </Pressable>

      {expanded && (
        <View style={styles.content}>
          {group.products.map(product => (
            <View key={product.id} style={styles.productCard}>
              <View style={styles.productHeading}>
                <Text style={styles.productName}>{product.name}</Text>
                <View style={styles.quantityBadge}>
                  <Text style={styles.quantityText}>
                    Qty {product.quantity}
                  </Text>
                </View>
              </View>
              <Text style={styles.productCode}>{product.code}</Text>
              {product.description ? (
                <Text style={styles.description}>{product.description}</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginTop: 12,
    overflow: 'hidden',
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: smtProcessColors.finish.badgeBackground,
  },
  headerText: { flex: 1, gap: 3 },
  code: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  summary: { fontSize: 12, color: colors.textSecondary },
  content: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceVariant,
    padding: 14,
    gap: 10,
  },
  productCard: {
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${colors.textMuted}30`,
    padding: 12,
  },
  productHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  productName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  quantityBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: smtProcessColors.finish.badgeBackground,
  },
  quantityText: {
    fontSize: 11,
    fontWeight: '700',
    color: smtProcessColors.finish.accent,
  },
  productCode: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  description: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
    marginTop: 6,
  },
});

export default ProductGroupSection;

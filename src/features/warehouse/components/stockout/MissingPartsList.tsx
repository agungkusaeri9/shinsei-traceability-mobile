import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { colors } from '../../../../theme';
import StockOutCollapsibleSection from './StockOutCollapsibleSection';
import type { MissingPart } from '../../types';

type Props = {
  parts: MissingPart[];
};

/** "Part Belum Tersedia" block listing parts with insufficient stock. */
const MissingPartsList: React.FC<Props> = ({ parts }) => {
  if (parts.length === 0) {
    return null;
  }

  const missingCount = parts.reduce((total, part) => total + part.stkCount, 0);

  return (
    <StockOutCollapsibleSection
      title="Part Belum Tersedia"
      summary={`${parts.length} part · kurang ${missingCount} STK`}
      icon={<AlertCircle color={colors.warning} size={18} />}
      accent={colors.warning}
    >
      {parts.map((part, index) => (
        <View
          key={part.partId}
          style={[styles.item, index > 0 && styles.itemDivider]}
        >
          <Text style={styles.partNumber}>{part.partNumber}</Text>
          <Text style={styles.quantity}>Kurang {part.stkCount} STK</Text>
        </View>
      ))}
    </StockOutCollapsibleSection>
  );
};

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  itemDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceVariant,
  },
  partNumber: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  quantity: { fontSize: 12, fontWeight: '600', color: '#92400E' },
});

export default MissingPartsList;

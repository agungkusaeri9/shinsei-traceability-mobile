import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { colors, shadows } from '../../../theme';

export type ZNumberOption = {
  productPartId: number;
  zNumber: number;
  partNumber: string;
};

type Props = {
  visible: boolean;
  stkNumber: string;
  options: ZNumberOption[];
  accentColor: string;
  onSelect: (productPartId: number) => void;
  onClose: () => void;
};

const ZNumberSelectionModal: React.FC<Props> = ({
  visible,
  stkNumber,
  options,
  accentColor,
  onSelect,
  onClose,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}
  >
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable style={styles.card} onPress={event => event.stopPropagation()}>
        <Text style={styles.title}>Pilih Z Number</Text>
        <Text style={styles.description}>
          STK {stkNumber} cocok dengan beberapa posisi. Pilih posisi yang sedang
          dikerjakan.
        </Text>

        <View style={styles.optionList}>
          {options.map(option => (
            <TouchableOpacity
              key={option.productPartId}
              activeOpacity={0.8}
              style={[styles.option, { borderColor: accentColor }]}
              onPress={() => onSelect(option.productPartId)}
            >
              <Text style={[styles.zNumber, { color: accentColor }]}>
                Z{option.zNumber}
              </Text>
              <Text style={styles.partNumber}>{option.partNumber || '-'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Batal</Text>
        </TouchableOpacity>
      </Pressable>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    ...shadows.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  optionList: {
    gap: 10,
    marginTop: 18,
  },
  option: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  zNumber: {
    fontSize: 17,
    fontWeight: '800',
  },
  partNumber: {
    color: colors.textSecondary,
    flex: 1,
    fontSize: 13,
    marginLeft: 16,
    textAlign: 'right',
  },
  cancelButton: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ZNumberSelectionModal;

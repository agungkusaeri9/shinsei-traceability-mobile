import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import type { ScrollViewProps } from 'react-native';
import { ChevronDown, ChevronUp, CheckCircle2, X } from 'lucide-react-native';
import { colors, shadows } from '../../../theme';

export type DropdownOption = {
  id: string;
  label: string;
};

type Props = {
  label?: string;
  options: DropdownOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  required?: boolean;
  clearable?: boolean;
  onToggle?: (isOpen: boolean) => void;
  onSearchChange?: (value: string) => void;
  remoteSearch?: boolean;
  listKey?: string;
  onEndReached?: () => void;
  listFooter?: React.ReactNode;
  onSearchFocus?: () => void;
  hideTriggerWhileOpen?: boolean;
  compact?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
  refreshControl?: ScrollViewProps['refreshControl'];
  selectedCountLabel?: string;
} & (
  | {
      selectedValue: string;
      onSelect: (id: string) => void;
      selectedValues?: never;
      onSelectMany?: never;
    }
  | {
      selectedValues: string[];
      onSelectMany: (ids: string[]) => void;
      selectedValue?: never;
      onSelect?: never;
    }
);

/**
 * Inline dropdown matching PartAcceptanceScreen UX pattern.
 * Tap trigger → opens inline search + scrollable list below.
 */
const InlineDropdown: React.FC<Props> = ({
  label,
  options,
  selectedValue,
  onSelect,
  selectedValues,
  onSelectMany,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari...',
  required = false,
  clearable = false,
  onToggle,
  onSearchChange,
  remoteSearch = false,
  listKey,
  onEndReached,
  listFooter,
  onSearchFocus,
  hideTriggerWhileOpen = false,
  compact = false,
  disabled = false,
  emptyMessage = 'Data tidak ditemukan',
  refreshControl,
  selectedCountLabel = 'Order',
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (remoteSearch) return options;
    const query = search.trim().toLowerCase();
    return query
      ? options.filter(option => option.label.toLowerCase().includes(query))
      : options;
  }, [search, options, remoteSearch]);

  const handleScroll: ScrollViewProps['onScroll'] = ({ nativeEvent }) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    const distanceFromEnd =
      contentSize.height - layoutMeasurement.height - contentOffset.y;
    if (distanceFromEnd <= 80 && contentOffset.y > 0) {
      onEndReached?.();
    }
  };

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    onToggle?.(next);
    if (!next) {
      setSearch('');
      onSearchChange?.('');
    }
  };

  const handleSelect = (id: string) => {
    if (selectedValues && onSelectMany) {
      onSelectMany(
        selectedValues.includes(id)
          ? selectedValues.filter(value => value !== id)
          : [...selectedValues, id],
      );
      return;
    }
    setOpen(false);
    setSearch('');
    onSearchChange?.('');
    onToggle?.(false);
    onSelect?.(id);
  };

  const handleClear = () => {
    if (onSelectMany) onSelectMany([]);
    else onSelect?.('');
    setSearch('');
    onSearchChange?.('');
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    onSearchChange?.(value);
  };

  const hasSelection = Boolean(selectedValues?.length || selectedValue);
  const showClear = clearable && hasSelection;
  const selectedLabel = selectedValues
    ? `${selectedValues.length} ${selectedCountLabel} dipilih`
    : options.find(o => o.id === selectedValue)?.label || selectedValue;
  const fillsAvailableSpace = compact && open;
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={[styles.row, fillsAvailableSpace && styles.fill]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.trigger,
          compact && styles.compactTrigger,
          open && hideTriggerWhileOpen && styles.hidden,
          required && !hasSelection && styles.triggerRequired,
        ]}
        onPress={toggleOpen}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled }}
      >
        <Text
          style={[
            styles.triggerText,
            !hasSelection && styles.triggerPlaceholder,
          ]}
          numberOfLines={1}
        >
          {hasSelection ? selectedLabel || placeholder : placeholder}
        </Text>
        {showClear && (
          <TouchableOpacity
            onPress={handleClear}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Hapus pilihan"
            style={compact && styles.clearWithChevron}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X color={colors.textMuted} size={16} />
          </TouchableOpacity>
        )}
        {(compact || !showClear) && (
          <Chevron color={colors.textMuted} size={16} />
        )}
      </TouchableOpacity>

      {open && (
        <View
          style={[styles.dropdownContainer, fillsAvailableSpace && styles.fill]}
        >
          <TextInput
            style={[styles.dropdownSearch, compact && styles.compactSearch]}
            accessibilityLabel={searchPlaceholder}
            placeholder={searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={handleSearchChange}
            onFocus={onSearchFocus}
            editable={!disabled}
            returnKeyType={compact ? 'done' : undefined}
          />
          <ScrollView
            key={listKey}
            style={fillsAvailableSpace ? styles.fill : styles.dropdownList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={compact ? 'on-drag' : 'none'}
            refreshControl={refreshControl}
            onScroll={onEndReached ? handleScroll : undefined}
            scrollEventThrottle={onEndReached ? 100 : undefined}
          >
            {filtered.length === 0 ? (
              <Text style={styles.dropdownEmpty}>{emptyMessage}</Text>
            ) : (
              filtered.map(item => {
                const isSelected =
                  selectedValues?.includes(item.id) ??
                  selectedValue === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.7}
                    style={[
                      styles.dropdownItem,
                      compact && styles.compactItem,
                      isSelected && styles.dropdownItemActive,
                    ]}
                    onPress={() => handleSelect(item.id)}
                    disabled={disabled}
                    accessibilityRole={selectedValues ? 'checkbox' : 'button'}
                    accessibilityState={
                      selectedValues
                        ? { checked: isSelected, disabled }
                        : { selected: isSelected, disabled }
                    }
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        isSelected && styles.dropdownItemTextActive,
                      ]}
                      numberOfLines={compact ? 2 : 1}
                    >
                      {item.label}
                    </Text>
                    {isSelected && (
                      <CheckCircle2 color={colors.success} size={16} />
                    )}
                  </TouchableOpacity>
                );
              })
            )}
            {listFooter}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { zIndex: 1 },
  fill: { flex: 1 },
  hidden: { display: 'none' },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: `${colors.textMuted}30`,
    ...shadows.sm,
  },
  triggerRequired: {
    borderColor: `${colors.warning}60`,
  },
  compactTrigger: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 6 },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    marginRight: 8,
  },
  triggerPlaceholder: {
    color: colors.textMuted,
  },
  clearWithChevron: { marginRight: 12 },
  dropdownContainer: {
    marginTop: 4,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${colors.textMuted}20`,
    overflow: 'hidden',
    ...shadows.md,
  },
  dropdownSearch: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: `${colors.textMuted}15`,
  },
  dropdownList: { maxHeight: 180 },
  compactSearch: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 6 },
  dropdownEmpty: {
    padding: 16,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: `${colors.textMuted}10`,
  },
  dropdownItemActive: {
    backgroundColor: `${colors.success}10`,
  },
  compactItem: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 6 },
  dropdownItemText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    marginRight: 8,
  },
  dropdownItemTextActive: {
    fontWeight: '700',
    color: colors.success,
  },
});

export default InlineDropdown;

import React from 'react';
import { FlatList, Pressable, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import StockOutScanningList from '../src/features/warehouse/components/stockout/StockOutScanningList';

jest.mock('react-native', () => ({
  FlatList: 'FlatList',
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: (styles: unknown) => styles },
}));

jest.mock('lucide-react-native', () => ({
  AlertCircle: 'AlertCircle',
  CheckCircle2: 'CheckCircle2',
  ChevronDown: 'ChevronDown',
  ChevronRight: 'ChevronRight',
  Circle: 'Circle',
  Search: 'Search',
  X: 'X',
}));

const props: React.ComponentProps<typeof StockOutScanningList> = {
  parts: [
    { partId: 1, partNumber: 'PART-A', stkNumber: 'STK-001', stkCount: 1 },
    { partId: 1, partNumber: 'PART-A', stkNumber: 'STK-002', stkCount: 1 },
    { partId: 2, partNumber: 'PART-B', stkNumber: 'STK-003', stkCount: 1 },
  ],
  missingParts: [
    { partId: 3, partNumber: 'PART-C', stkNumber: null, stkCount: 5 },
  ],
  scannedStkNumbers: new Set(),
  availableCount: 3,
  scannedCount: 0,
  pendingCount: 0,
  isSubmitting: false,
  onSubmit: jest.fn(),
  onCancel: jest.fn(),
};

it('groups STKs, filters by barcode and moves completed groups to the scanned tab', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<StockOutScanningList {...props} />);
  });

  const rows = () => renderer.root.findByType(FlatList).props.data;
  const tab = (index: number) =>
    renderer.root
      .findAllByType(Pressable)
      .filter(node => node.props.accessibilityRole === 'tab')[index];
  const search = async (value: string) => {
    await act(async () => {
      renderer.root.findByType(TextInput).props.onChangeText(value);
    });
  };
  const pressSearch = async (label: string) => {
    await act(async () => {
      renderer.root
        .findAllByType(Pressable)
        .find(node => node.props.accessibilityLabel === label)
        ?.props.onPress();
    });
  };

  expect(rows()).toEqual([
    expect.objectContaining({
      partNumber: 'PART-A',
      total: 2,
      expanded: false,
    }),
    expect.objectContaining({ partNumber: 'PART-B', singleStk: 'STK-003' }),
  ]);

  expect(renderer.root.findAllByType(TextInput)).toHaveLength(0);
  await pressSearch('Buka pencarian STK');
  await search(' stk-002 ');
  expect(rows()).toEqual([
    expect.objectContaining({ partNumber: 'PART-A', expanded: true }),
    expect.objectContaining({ stkNumber: 'STK-002' }),
  ]);

  await act(async () => {
    renderer.update(
      <StockOutScanningList
        {...props}
        scannedStkNumbers={new Set(['STK-001', 'STK-002'])}
        scannedCount={2}
      />,
    );
  });
  expect(rows()).toEqual([]);

  await act(async () => tab(1).props.onPress());
  expect(rows()).toEqual([
    expect.objectContaining({ partNumber: 'PART-A', scanned: 2, total: 2 }),
    expect.objectContaining({ stkNumber: 'STK-002' }),
  ]);

  await act(async () => tab(2).props.onPress());
  await search('part-c');
  expect(rows()).toEqual([
    expect.objectContaining({ type: 'missing', part: props.missingParts[0] }),
  ]);
  await pressSearch('Tutup pencarian');
  expect(renderer.root.findAllByType(TextInput)).toHaveLength(0);
  await act(async () => tab(0).props.onPress());
  expect(rows()).toEqual([
    expect.objectContaining({ partNumber: 'PART-B', singleStk: 'STK-003' }),
  ]);
  await act(async () => renderer.unmount());
});

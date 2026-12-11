import React from 'react';
import { FlatList, Pressable, Text, TextInput } from 'react-native';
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
  finishPartOrders: [],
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

it('shows finished STKs separately by order and searches their barcodes', async () => {
  const finishPartOrders = [
    {
      orderNumber: 'WO-01',
      finishParts: [
        { partId: 1, partNumber: 'PART-A', stkNumber: 'STK-101', stkCount: 2 },
      ],
    },
    {
      orderNumber: 'WO-02',
      finishParts: [
        { partId: 2, partNumber: 'PART-A', stkNumber: 'STK-102', stkCount: 1 },
      ],
    },
    { orderNumber: 'WO-03' },
  ];
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <StockOutScanningList {...props} finishPartOrders={finishPartOrders} />,
    );
  });
  const list = () => renderer.root.findByType(FlatList);
  const tabs = () =>
    renderer.root
      .findAllByType(Pressable)
      .filter(node => node.props.accessibilityRole === 'tab');

  expect(tabs()).toHaveLength(4);
  expect(
    tabs()[3]
      .findAllByType(Text)
      .map(node => node.props.children),
  ).toEqual(['Finish Part', 3]);
  await act(async () => tabs()[3].props.onPress());
  expect(list().props.data).toEqual([
    expect.objectContaining({ orderNumber: 'WO-01', stkCount: 2 }),
    expect.objectContaining({ orderNumber: 'WO-02', stkCount: 1 }),
  ]);
  const firstGroup = list().props.data[0];
  const renderedGroup = list().props.renderItem({ item: firstGroup });
  await act(async () => renderedGroup.props.onPress());
  expect(list().props.data).toEqual([
    expect.objectContaining({ orderNumber: 'WO-01', expanded: true }),
    expect.objectContaining({ stkNumber: 'STK-101' }),
    expect.objectContaining({ orderNumber: 'WO-02', expanded: false }),
  ]);

  await act(async () => {
    renderer.root
      .findByProps({ accessibilityLabel: 'Buka pencarian STK' })
      .props.onPress();
  });
  await act(async () => {
    renderer.root.findByType(TextInput).props.onChangeText('stk-102');
  });
  expect(list().props.data).toEqual([
    expect.objectContaining({ orderNumber: 'WO-02', expanded: true }),
    expect.objectContaining({ stkNumber: 'STK-102' }),
  ]);
  await act(async () => tabs()[1].props.onPress());
  expect(list().props.data).toEqual([]);
  await act(async () => renderer.unmount());
});

it('shows the Finish Part tab even when no history is returned', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<StockOutScanningList {...props} />);
  });
  const tabs = () =>
    renderer.root
      .findAllByType(Pressable)
      .filter(node => node.props.accessibilityRole === 'tab');
  expect(tabs()).toHaveLength(4);
  await act(async () => tabs()[3].props.onPress());
  const list = renderer.root.findByType(FlatList);
  expect(list.props.data).toEqual([]);
  expect(list.props.ListEmptyComponent.props.children).toBe(
    'Belum ada part yang sudah diproses.',
  );
  await act(async () => renderer.unmount());
});

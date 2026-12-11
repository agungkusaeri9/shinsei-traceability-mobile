import React from 'react';
import { Pressable, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import StockOutConfirmOrder from '../src/features/warehouse/components/stockout/StockOutConfirmOrder';
import type { OrderSummary } from '../src/features/warehouse/types';

jest.mock('react-native', () => ({
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
  StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 1 },
}));

jest.mock('lucide-react-native', () => ({
  AlertCircle: 'AlertCircle',
  ChevronDown: 'ChevronDown',
  ChevronUp: 'ChevronUp',
  ClipboardList: 'ClipboardList',
  Factory: 'Factory',
  ScanBarcode: 'ScanBarcode',
}));

const firstOrder: OrderSummary = {
  id: 1,
  orderNumber: 'ORD-1',
  poNumber: 'PO-1',
  productName: 'Model A',
  customerName: 'Customer A',
  pcbModelFace: 'A',
  lotNumber: 'LOT-1',
  lotQuantity: 100,
  orderStatus: 'CREATED',
  stkCounter: 0,
  updatedBy: '',
  createdAt: '',
  updatedAt: '',
};

it('keeps the summaries visible and expands order and missing part details independently', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <StockOutConfirmOrder
        orders={[firstOrder, { ...firstOrder, id: 2, orderNumber: 'ORD-2' }]}
        availableCount={10}
        missingParts={[
          { partId: 2, partNumber: 'PART-2', stkNumber: null, stkCount: 3 },
        ]}
        onBack={jest.fn()}
        onStartScan={jest.fn()}
      />,
    );
  });

  const section = (index: number) =>
    renderer.root.findAllByType(Pressable)[index];
  const hasText = (text: string) =>
    renderer.root
      .findAllByType(Text)
      .some(node => node.props.children === text);

  expect(hasText('1 lot dipilih · 2 order')).toBe(true);
  expect(hasText('1 part · kurang 3 STK')).toBe(true);
  expect(hasText('ORD-2')).toBe(false);
  expect(hasText('PART-2')).toBe(false);

  await act(async () => section(0).props.onPress());
  expect(section(0).props.accessibilityState.expanded).toBe(true);
  expect(hasText('ORD-2')).toBe(true);
  expect(hasText('Order Number')).toBe(true);
  expect(hasText('Lot Quantity')).toBe(true);
  expect(hasText('100')).toBe(true);
  expect(hasText('PART-2')).toBe(false);

  await act(async () => section(1).props.onPress());
  await act(async () => section(0).props.onPress());
  expect(hasText('ORD-2')).toBe(false);
  expect(hasText('PART-2')).toBe(true);
  expect(hasText('STK siap di-scan')).toBe(true);

  await act(async () => renderer.unmount());
});

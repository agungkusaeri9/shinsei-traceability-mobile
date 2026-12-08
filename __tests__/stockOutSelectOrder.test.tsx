import React from 'react';
import { TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import StockOutSelectOrder from '../src/features/warehouse/components/stockout/StockOutSelectOrder';

jest.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  RefreshControl: 'RefreshControl',
  ScrollView: 'ScrollView',
  StyleSheet: { create: (styles: unknown) => styles },
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
}));

jest.mock('lucide-react-native', () => ({ Factory: 'Factory' }));
jest.mock('../src/components/Button', () => 'Button');
jest.mock(
  '../src/features/warehouse/components/InfoBanner',
  () => 'InfoBanner',
);
jest.mock(
  '../src/features/warehouse/components/InlineDropdown',
  () => 'InlineDropdown',
);

it('menampilkan Created sebagai filter default dan dapat mengaktifkan Partial', async () => {
  const onToggleOrderStatus = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(
      <StockOutSelectOrder
        refreshing={false}
        onRefresh={jest.fn()}
        loadingOrders={false}
        orderStatuses={['created']}
        onToggleOrderStatus={onToggleOrderStatus}
        orderOptions={[]}
        selectedOrderId={null}
        onSelectOrder={jest.fn()}
        onToggleDropdown={jest.fn()}
        onSearch={jest.fn()}
        loadingOrderDetail={false}
        onCancel={jest.fn()}
      />,
    );
  });

  const statusFilters = renderer.root
    .findAllByType(TouchableOpacity)
    .filter(node => node.props.accessibilityRole === 'checkbox');

  expect(statusFilters).toHaveLength(2);
  expect(statusFilters[0].props.accessibilityState.checked).toBe(true);
  expect(statusFilters[1].props.accessibilityState.checked).toBe(false);

  await act(async () => statusFilters[1].props.onPress());
  expect(onToggleOrderStatus).toHaveBeenCalledWith('partial');

  await act(async () => renderer.unmount());
});

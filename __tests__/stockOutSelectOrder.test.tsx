import React from 'react';
import {
  Keyboard,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import Button from '../src/components/Button';
import InlineDropdown from '../src/features/warehouse/components/InlineDropdown';
import StockOutSelectOrder from '../src/features/warehouse/components/stockout/StockOutSelectOrder';

jest.mock('react-native', () => ({
  Keyboard: {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    dismiss: jest.fn(),
    isVisible: jest.fn(() => false),
  },
  Platform: { OS: 'android' },
  ScrollView: 'ScrollView',
  RefreshControl: 'RefreshControl',
  StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 1 },
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
}));

jest.mock('lucide-react-native', () => ({
  Factory: 'Factory',
  ChevronDown: 'ChevronDown',
  ChevronUp: 'ChevronUp',
  CheckCircle2: 'CheckCircle2',
  X: 'X',
}));
jest.mock('../src/components/Button', () => 'Button');

beforeEach(() => jest.clearAllMocks());

it('menampilkan Created sebagai filter default dan dapat mengaktifkan Partial', async () => {
  const onToggleOrderStatus = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(
      <StockOutSelectOrder
        refreshing={false}
        onRefresh={jest.fn()}
        loadingOrders={false}
        loadingMoreOrders={false}
        hasMoreOrders={false}
        loadMoreOrdersFailed={false}
        orderSearch=""
        onOrderSearchChange={jest.fn()}
        onLoadMoreOrders={jest.fn()}
        orderStatuses={['created']}
        onToggleOrderStatus={onToggleOrderStatus}
        orderOptions={[]}
        selectedOrderNumbers={[]}
        onSelectOrders={jest.fn()}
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

it('membuka dropdown sekali ketuk dan memilih beberapa order dengan pencarian aktif', async () => {
  const orders = [
    { id: 'WO-001', label: 'WO-001 - Customer Alpha' },
    { id: 'WO-002', label: 'WO-002 - Customer Beta' },
  ];
  const onSelectOrders = jest.fn();
  const onLoadMoreOrders = jest.fn();
  const onOrderSearchChange = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;

  const Selection = () => {
    const [selected, setSelected] = React.useState<string[]>([]);
    const [query, setQuery] = React.useState('');
    const results =
      query === 'beta' ? [orders[1]] : query === 'alpha' ? [orders[0]] : orders;
    return (
      <StockOutSelectOrder
        refreshing={false}
        onRefresh={jest.fn()}
        loadingOrders={false}
        loadingMoreOrders={false}
        hasMoreOrders
        loadMoreOrdersFailed={false}
        orderSearch={query}
        onOrderSearchChange={value => {
          onOrderSearchChange(value);
          setQuery(value.trim());
        }}
        onLoadMoreOrders={onLoadMoreOrders}
        orderStatuses={['created']}
        onToggleOrderStatus={jest.fn()}
        orderOptions={results}
        selectedOrderNumbers={selected}
        onSelectOrders={next => {
          setSelected(next);
          onSelectOrders(next);
        }}
        onSearch={jest.fn()}
        loadingOrderDetail={false}
        onCancel={jest.fn()}
      />
    );
  };
  await act(async () => {
    renderer = ReactTestRenderer.create(<Selection />);
  });

  const findButton = (label: string) =>
    renderer.root
      .findAllByType(TouchableOpacity)
      .find(button =>
        button.findAllByType(Text).some(text => text.props.children === label),
      );
  const guidance = () =>
    renderer.root
      .findAllByType(Text)
      .some(
        text =>
          text.props.children === 'Pilih Order untuk memulai proses stock out',
      );

  expect(guidance()).toBe(true);
  expect(findButton(orders[0].label)).toBeUndefined();
  expect(
    renderer.root.findByType(ScrollView).props.refreshControl.props.enabled,
  ).toBe(true);
  await act(async () => findButton('Pilih Order...')?.props.onPress());
  expect(guidance()).toBe(true);
  expect(findButton(orders[0].label)).toBeDefined();
  const [outerScroll, orderScroll] = renderer.root.findAllByType(ScrollView);
  expect(outerScroll.props.scrollEnabled).toBe(false);
  expect(outerScroll.props.refreshControl.props.enabled).toBe(false);
  expect(orderScroll.props.style).toEqual({ flex: 1 });
  const scrollOrders = (y: number) =>
    orderScroll.props.onScroll({
      nativeEvent: {
        contentOffset: { y },
        contentSize: { height: 500 },
        layoutMeasurement: { height: 200 },
      },
    });
  scrollOrders(100);
  expect(onLoadMoreOrders).not.toHaveBeenCalled();
  scrollOrders(250);
  expect(onLoadMoreOrders).toHaveBeenCalledTimes(1);
  const actionTitles = () =>
    renderer.root.findAllByType(Button).map(button => button.props.title);
  expect(actionTitles()).toEqual(['Batal', 'Cari']);

  const search = renderer.root.findByType(TextInput);
  await act(async () => search.props.onFocus());
  expect(actionTitles()).toEqual([]);
  expect(
    renderer.root.findByType(InlineDropdown).props.hideTriggerWhileOpen,
  ).toBe(true);
  expect(guidance()).toBe(true);

  await act(async () => search.props.onChangeText(' beta '));
  expect(onOrderSearchChange).toHaveBeenCalledWith(' beta ');
  expect(findButton(orders[0].label)).toBeUndefined();
  expect(findButton(orders[1].label)).toBeDefined();

  const onKeyboardHide = jest
    .mocked(Keyboard.addListener)
    .mock.calls.find(([name]) => name === 'keyboardDidHide')?.[1];
  await act(async () =>
    onKeyboardHide?.({
      duration: 0,
      easing: 'keyboard',
      endCoordinates: { screenX: 0, screenY: 800, width: 400, height: 0 },
    }),
  );
  expect(actionTitles()).toEqual(['Batal', 'Cari']);
  expect(
    renderer.root.findByType(InlineDropdown).props.hideTriggerWhileOpen,
  ).toBe(false);
  expect(search.props.value).toBe(' beta ');

  await act(async () => findButton(orders[1].label)?.props.onPress());
  expect(onSelectOrders).toHaveBeenCalledWith(['WO-002']);
  expect(search.props.value).toBe(' beta ');
  expect(findButton(orders[1].label)?.props.accessibilityState.checked).toBe(
    true,
  );

  await act(async () => search.props.onChangeText(' alpha '));
  await act(async () => findButton(orders[0].label)?.props.onPress());
  expect(onSelectOrders).toHaveBeenLastCalledWith(['WO-002', 'WO-001']);
  expect(findButton('2 Order dipilih')).toBeDefined();

  await act(async () => search.props.onChangeText(''));
  await act(async () => findButton(orders[1].label)?.props.onPress());
  expect(onSelectOrders).toHaveBeenLastCalledWith(['WO-001']);
  expect(Keyboard.dismiss).not.toHaveBeenCalled();
  expect(renderer.root.findAllByType(TextInput)).toHaveLength(1);

  await act(async () => renderer.unmount());
});

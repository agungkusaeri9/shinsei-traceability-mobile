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

it('tidak menampilkan filter status untuk pemilihan lot number', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;

  await act(async () => {
    renderer = ReactTestRenderer.create(
      <StockOutSelectOrder
        refreshing={false}
        onRefresh={jest.fn()}
        loadingOrderLots={false}
        loadingMoreOrderLots={false}
        hasMoreOrderLots={false}
        loadMoreOrderLotsFailed={false}
        orderLotSearch=""
        onOrderLotSearchChange={jest.fn()}
        onLoadMoreOrderLots={jest.fn()}
        orderLotOptions={[]}
        selectedLotNumbers={[]}
        onSelectOrderLots={jest.fn()}
        onSearch={jest.fn()}
        loadingOrderDetail={false}
        onCancel={jest.fn()}
      />,
    );
  });

  const statusFilters = renderer.root
    .findAllByType(TouchableOpacity)
    .filter(node => node.props.accessibilityRole === 'checkbox');

  expect(statusFilters).toHaveLength(0);

  await act(async () => renderer.unmount());
});

it('membuka dropdown sekali ketuk dan memilih beberapa lot dengan pencarian aktif', async () => {
  const orderLots = [
    { id: 'LOT-001', label: 'LOT-001 - Customer Alpha' },
    { id: 'LOT-002', label: 'LOT-002 - Customer Beta' },
  ];
  const onSelectOrderLots = jest.fn();
  const onLoadMoreOrderLots = jest.fn();
  const onOrderLotSearchChange = jest.fn();
  let renderer!: ReactTestRenderer.ReactTestRenderer;

  const Selection = () => {
    const [selected, setSelected] = React.useState<string[]>([]);
    const [query, setQuery] = React.useState('');
    const results =
      query === 'beta'
        ? [orderLots[1]]
        : query === 'alpha'
        ? [orderLots[0]]
        : orderLots;
    return (
      <StockOutSelectOrder
        refreshing={false}
        onRefresh={jest.fn()}
        loadingOrderLots={false}
        loadingMoreOrderLots={false}
        hasMoreOrderLots
        loadMoreOrderLotsFailed={false}
        orderLotSearch={query}
        onOrderLotSearchChange={value => {
          onOrderLotSearchChange(value);
          setQuery(value.trim());
        }}
        onLoadMoreOrderLots={onLoadMoreOrderLots}
        orderLotOptions={results}
        selectedLotNumbers={selected}
        onSelectOrderLots={next => {
          setSelected(next);
          onSelectOrderLots(next);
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
          text.props.children ===
          'Pilih Lot Number untuk memulai proses stock out',
      );

  expect(guidance()).toBe(true);
  expect(findButton(orderLots[0].label)).toBeUndefined();
  expect(
    renderer.root.findByType(ScrollView).props.refreshControl.props.enabled,
  ).toBe(true);
  await act(async () => findButton('Pilih Lot Number...')?.props.onPress());
  expect(guidance()).toBe(true);
  expect(findButton(orderLots[0].label)).toBeDefined();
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
  expect(onLoadMoreOrderLots).not.toHaveBeenCalled();
  scrollOrders(250);
  expect(onLoadMoreOrderLots).toHaveBeenCalledTimes(1);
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
  expect(onOrderLotSearchChange).toHaveBeenCalledWith(' beta ');
  expect(findButton(orderLots[0].label)).toBeUndefined();
  expect(findButton(orderLots[1].label)).toBeDefined();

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

  await act(async () => findButton(orderLots[1].label)?.props.onPress());
  expect(onSelectOrderLots).toHaveBeenCalledWith(['LOT-002']);
  expect(search.props.value).toBe(' beta ');
  expect(findButton(orderLots[1].label)?.props.accessibilityState.checked).toBe(
    true,
  );

  await act(async () => search.props.onChangeText(' alpha '));
  await act(async () => findButton(orderLots[0].label)?.props.onPress());
  expect(onSelectOrderLots).toHaveBeenLastCalledWith(['LOT-002', 'LOT-001']);
  expect(findButton('2 Lot Number dipilih')).toBeDefined();

  await act(async () => search.props.onChangeText(''));
  await act(async () => findButton(orderLots[1].label)?.props.onPress());
  expect(onSelectOrderLots).toHaveBeenLastCalledWith(['LOT-001']);
  expect(Keyboard.dismiss).not.toHaveBeenCalled();
  expect(renderer.root.findAllByType(TextInput)).toHaveLength(1);

  await act(async () => renderer.unmount());
});

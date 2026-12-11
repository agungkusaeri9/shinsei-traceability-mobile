import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useFocusEffect } from '@react-navigation/native';
import { useStockOutFlow } from '../src/features/warehouse/hooks/useStockOutFlow';
import httpClient from '../src/services/httpClient';
import { showError } from '../src/services/toastService';

jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('../src/hooks/useKeyenceScanner', () => ({
  useKeyenceScanner: jest.fn(),
}));
jest.mock('../src/services/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));
jest.mock('../src/services/toastService', () => ({
  showError: jest.fn(),
  showInfo: jest.fn(),
  showSuccess: jest.fn(),
}));

const mockGet = jest.mocked(httpClient.get);

it('appends order lots and resets pagination for remote API search', async () => {
  jest.useFakeTimers();
  jest.mocked(useFocusEffect).mockImplementation(effect => {
    React.useEffect(effect, [effect]);
  });

  const page = (ids: number[], hasNextPage: boolean) => ({
    data: {
      status: true,
      data: ids.map(id => ({
        id,
        lotNumber: `LOT-${id}`,
        products: [
          {
            id,
            name: `Product ${id}`,
            code: `PRO-${id}`,
            description: '',
            customerId: id,
            customerName: `Customer ${id}`,
            quantity: 100,
          },
        ],
        created_at: '2026-12-10T15:00:29.331967',
      })),
      pagination: { hasNextPage },
    },
  });
  mockGet
    .mockResolvedValueOnce(page([1], true))
    .mockResolvedValueOnce(page([2], false))
    .mockResolvedValueOnce(page([20], true))
    .mockRejectedValueOnce(new Error('Koneksi terputus'))
    .mockResolvedValueOnce(page([21], false));

  let flow!: ReturnType<typeof useStockOutFlow>;
  function TestFlow() {
    flow = useStockOutFlow({ onExit: jest.fn() });
    return null;
  }
  const lotIds = () => flow.orderLotDropdownOptions.map(option => option.id);
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(<TestFlow />);
    });
    expect(lotIds()).toEqual(['LOT-1']);
    await act(async () => flow.handleSelectOrderLots(['LOT-1']));

    await act(async () => {
      flow.handleLoadMoreOrderLots();
      flow.handleLoadMoreOrderLots();
    });
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(mockGet).toHaveBeenLastCalledWith('/OrderLots', {
      params: { page: 2, limit: 10, search: undefined },
    });
    expect(lotIds()).toEqual(['LOT-1', 'LOT-2']);
    expect(flow.hasMoreOrderLots).toBe(false);

    await act(async () => flow.handleOrderLotSearchChange(' lot '));
    expect(mockGet).toHaveBeenCalledTimes(2);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(mockGet).toHaveBeenNthCalledWith(3, '/OrderLots', {
      params: { page: 1, limit: 10, search: 'lot' },
    });
    expect(lotIds()).toEqual(['LOT-20']);
    await act(async () => flow.handleLoadMoreOrderLots());
    expect(lotIds()).toEqual(['LOT-20']);
    expect(flow.loadMoreOrderLotsFailed).toBe(true);
    await act(async () => flow.handleLoadMoreOrderLots());
    expect(mockGet).toHaveBeenLastCalledWith('/OrderLots', {
      params: { page: 2, limit: 10, search: 'lot' },
    });
    expect(lotIds()).toEqual(['LOT-20', 'LOT-21']);
    expect(flow.loadMoreOrderLotsFailed).toBe(false);
    expect(flow.selectedLotNumbers).toEqual(['LOT-1']);
  } finally {
    await act(async () => renderer?.unmount());
    jest.mocked(useFocusEffect).mockReset();
    mockGet.mockReset();
    jest.useRealTimers();
  }
});

it('enforces date and sequence FIFO independently for each part number', async () => {
  const oldest = 'STK202612079999';
  const next = 'STK202612080001';
  const newest = 'STK202612080002';
  const otherPart = 'STK202612080003';
  const finished = 'STK202612070001';
  const availableParts = [newest, next, otherPart, oldest].map(stkNumber => ({
    stkNumber,
    partId: stkNumber === otherPart ? 2 : 1,
    partNumber: stkNumber === otherPart ? 'PART-B' : 'PART-A',
    stkCount: 1,
  }));
  mockGet.mockResolvedValueOnce({
    data: {
      status: true,
      data: {
        orders: [
          {
            orderNumber: 'WO-01',
            lotNumber: 'LOT-01',
            finishParts: [
              {
                stkNumber: finished,
                partId: 3,
                partNumber: 'PART-A',
                stkCount: 1,
              },
            ],
          },
          {
            orderNumber: 'WO-02',
            lotNumber: 'LOT-01',
          },
        ],
        availableParts,
        missingParts: [],
      },
    },
  });

  let flow!: ReturnType<typeof useStockOutFlow>;
  function TestFlow() {
    flow = useStockOutFlow({ onExit: jest.fn() });
    return null;
  }

  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<TestFlow />);
  });
  await act(async () => flow.handleSelectOrderLots(['LOT-01']));
  await act(async () => flow.handleFetchOrderLots());
  await act(async () => flow.handleStartScan());
  mockGet.mockClear();

  const scan = (stkNumber: string) =>
    act(async () => flow.handleScanStk(stkNumber));
  await scan(finished);
  expect(flow.scannedStkNumbers.size).toBe(0);
  expect(mockGet).not.toHaveBeenCalled();
  await scan(next);
  expect(showError).toHaveBeenLastCalledWith(
    `Scan ${oldest} terlebih dahulu.`,
    'Urutan FIFO Stock Out',
  );
  expect(mockGet).not.toHaveBeenCalled();

  let rejectOldest!: (error: Error) => void;
  mockGet.mockReturnValueOnce(
    new Promise((_, reject) => {
      rejectOldest = reject;
    }),
  );
  let pendingScan!: Promise<void>;
  await act(async () => {
    pendingScan = flow.handleScanStk(oldest);
  });
  await scan(next);
  expect(showError).toHaveBeenLastCalledWith(
    `Tunggu validasi ${oldest} selesai, lalu scan ${next} lagi.`,
    'Urutan FIFO Stock Out',
  );
  expect(mockGet).toHaveBeenCalledTimes(1);

  mockGet.mockResolvedValueOnce({ data: { status: true, data: { id: 2 } } });
  await scan(otherPart);
  expect(flow.scannedStkNumbers).toEqual(new Set([otherPart]));

  await act(async () => {
    rejectOldest(new Error('Batch tidak tersedia'));
    await pendingScan;
  });
  await scan(next);
  expect(showError).toHaveBeenLastCalledWith(
    `Scan ${oldest} terlebih dahulu.`,
    'Urutan FIFO Stock Out',
  );

  mockGet.mockResolvedValueOnce({ data: { status: true, data: { id: 1 } } });
  await scan(oldest);
  await scan(newest);
  expect(showError).toHaveBeenLastCalledWith(
    `Scan ${next} terlebih dahulu.`,
    'Urutan FIFO Stock Out',
  );

  mockGet.mockResolvedValueOnce({ data: { status: true, data: { id: 3 } } });
  await scan(next);
  mockGet.mockResolvedValueOnce({ data: { status: true, data: { id: 4 } } });
  await scan(newest);
  expect(flow.scannedStkNumbers).toEqual(
    new Set([otherPart, oldest, next, newest]),
  );
  jest
    .mocked(httpClient.post)
    .mockResolvedValueOnce({ data: { status: true } });
  await act(async () => flow.handleSubmit());
  expect(httpClient.post).toHaveBeenCalledWith(
    '/MaterialFeedings/ByOrderNumbers',
    {
      orderNumbers: ['WO-01', 'WO-02'],
      processedDate: expect.any(String),
      materialFeedingItems: [
        { partBatchId: 2 },
        { partBatchId: 1 },
        { partBatchId: 3 },
        { partBatchId: 4 },
      ],
    },
  );
  await act(async () => renderer.unmount());
});

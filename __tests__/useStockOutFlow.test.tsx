import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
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
            finishParts: [
              {
                stkNumber: finished,
                partId: 3,
                partNumber: 'PART-A',
                stkCount: 1,
              },
            ],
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
  await act(async () => flow.handleSelectOrders(['WO-01']));
  await act(async () => flow.handleFetchOrder());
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
      orderNumbers: ['WO-01'],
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

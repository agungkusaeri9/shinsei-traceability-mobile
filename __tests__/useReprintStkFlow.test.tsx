import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useReprintStkFlow } from '../src/features/warehouse/hooks/useReprintStkFlow';
import { fetchAreas } from '../src/features/warehouse/services/partAcceptanceService';
import {
  fetchPrinterConfig,
  fetchReprintStks,
} from '../src/features/warehouse/services/reprintStkService';

jest.mock('../src/features/warehouse/services/partAcceptanceService', () => ({
  fetchAreas: jest.fn(),
}));
jest.mock('../src/features/warehouse/services/reprintStkService', () => ({
  fetchPrinterConfig: jest.fn(),
  fetchReprintStks: jest.fn(),
  getReprintRack: jest.fn(),
  reprintStk: jest.fn(),
}));
jest.mock('../src/services/toastService', () => ({
  showError: jest.fn(),
  showSuccess: jest.fn(),
}));

const mockFetchAreas = jest.mocked(fetchAreas);
const mockFetchPrinterConfig = jest.mocked(fetchPrinterConfig);
const mockFetchReprintStks = jest.mocked(fetchReprintStks);

it('debounces remote STK search and keeps the search on the next page', async () => {
  jest.useFakeTimers();
  mockFetchAreas.mockResolvedValue([
    { id: 1, name: 'Warehouse 1' },
    { id: 2, name: 'Warehouse 2' },
  ]);
  mockFetchPrinterConfig.mockResolvedValue({
    id: 2,
    ip: '192.168.10.59',
    areaId: 2,
    areaName: 'Warehouse 2',
  });
  mockFetchReprintStks
    .mockResolvedValueOnce({
      items: [],
      pagination: {
        page: 1,
        limit: 20,
        totalPages: 1,
        total: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      },
    })
    .mockResolvedValueOnce({
      items: [],
      pagination: {
        page: 1,
        limit: 20,
        totalPages: 2,
        total: 21,
        hasPreviousPage: false,
        hasNextPage: true,
      },
    })
    .mockResolvedValueOnce({
      items: [],
      pagination: {
        page: 2,
        limit: 20,
        totalPages: 2,
        total: 21,
        hasPreviousPage: true,
        hasNextPage: false,
      },
    });

  let flow!: ReturnType<typeof useReprintStkFlow>;
  function TestFlow() {
    flow = useReprintStkFlow();
    return null;
  }

  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(<TestFlow />);
    });
    expect(mockFetchReprintStks).toHaveBeenLastCalledWith(2, 1, '');

    await act(async () => {
      flow.setSearch('STK2026');
      flow.setSearch('STK202612160109');
    });
    await act(async () => {
      jest.advanceTimersByTime(499);
    });
    expect(mockFetchReprintStks).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(mockFetchReprintStks).toHaveBeenNthCalledWith(
      2,
      2,
      1,
      'STK202612160109',
    );

    await act(async () => flow.handleLoadMore());
    expect(mockFetchReprintStks).toHaveBeenNthCalledWith(
      3,
      2,
      2,
      'STK202612160109',
    );
  } finally {
    await act(async () => renderer?.unmount());
    jest.useRealTimers();
  }
});

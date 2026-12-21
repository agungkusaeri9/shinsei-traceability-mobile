import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useFocusEffect } from '@react-navigation/native';

import { useSmtFinishFlow } from '../src/features/smt/hooks/useSmtFinishFlow';
import httpClient from '../src/services/httpClient';

jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('../src/services/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));
jest.mock('../src/services/toastService', () => ({
  showError: jest.fn(),
  showSuccess: jest.fn(),
}));

const mockGet = jest.mocked(httpClient.get);

it('melakukan lazy loading dan debounce remote search untuk seluruh lot', async () => {
  jest.useFakeTimers();
  jest.mocked(useFocusEffect).mockImplementation(effect => {
    React.useEffect(effect, [effect]);
  });

  const page = (lotNumbers: string[], hasNextPage: boolean) => ({
    data: {
      status: true,
      message: 'Success',
      data: lotNumbers.map((lotNumber, index) => ({
        id: index + 1,
        lotNumber,
        customerName: `Customer ${index + 1}`,
        productName: `Product ${index + 1}`,
      })),
      pagination: {
        page: 1,
        limit: 20,
        totalPages: hasNextPage ? 2 : 1,
        total: lotNumbers.length,
        hasPreviousPage: false,
        hasNextPage,
      },
    },
  });

  mockGet
    .mockResolvedValueOnce(page(['LOT-1'], true))
    .mockResolvedValueOnce(page(['LOT-2'], false))
    .mockResolvedValueOnce(page(['SEARCHED-LOT'], false));

  let flow!: ReturnType<typeof useSmtFinishFlow>;
  function TestFlow() {
    flow = useSmtFinishFlow();
    return null;
  }
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(<TestFlow />);
    });
    expect(flow.lotOptions.map(option => option.id)).toEqual(['LOT-1']);

    await act(async () => flow.handleLoadMoreLots());
    expect(mockGet).toHaveBeenNthCalledWith(2, '/OrderLots/search', {
      params: { q: '', page: 2, limit: 20 },
    });
    expect(flow.lotOptions.map(option => option.id)).toEqual([
      'LOT-1',
      'LOT-2',
    ]);

    await act(async () => flow.handleLotSearchChange(' searched '));
    expect(mockGet).toHaveBeenCalledTimes(2);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(mockGet).toHaveBeenNthCalledWith(3, '/OrderLots/search', {
      params: { q: 'searched', page: 1, limit: 20 },
    });
    expect(flow.lotOptions.map(option => option.id)).toEqual(['SEARCHED-LOT']);
  } finally {
    await act(async () => renderer?.unmount());
    jest.mocked(useFocusEffect).mockReset();
    mockGet.mockReset();
    jest.useRealTimers();
  }
});

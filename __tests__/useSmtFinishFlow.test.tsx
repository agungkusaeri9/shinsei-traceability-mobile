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
const mockPost = jest.mocked(httpClient.post);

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

it('mengirim semua nama product dengan separator slash dan STK Count', async () => {
  jest.mocked(useFocusEffect).mockImplementation(effect => {
    React.useEffect(effect, [effect]);
  });

  mockGet
    .mockResolvedValueOnce({
      data: {
        status: true,
        message: 'Success',
        data: [{ id: 1, lotNumber: 'LOT-1' }],
        pagination: {
          page: 1,
          limit: 20,
          totalPages: 1,
          total: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
    })
    .mockResolvedValueOnce({
      data: {
        status: true,
        message: 'Success',
        data: [
          {
            code: 'MODEL-A',
            customer: { id: 1, name: 'Customer A' },
            products: [
              {
                id: 335,
                name: 'Variant A',
                code: 'MODEL-A',
                description: '',
                customerId: 1,
                customerName: 'Customer A',
                quantity: 100,
              },
              {
                id: 336,
                name: 'Variant B',
                code: 'MODEL-A',
                description: '',
                customerId: 1,
                customerName: 'Customer A',
                quantity: 200,
              },
            ],
          },
          {
            code: 'MODEL-B',
            customer: { id: 1, name: 'Customer A' },
            products: [
              {
                id: 337,
                name: 'Variant C',
                code: 'MODEL-B',
                description: '',
                customerId: 1,
                customerName: 'Customer A',
                quantity: 300,
              },
            ],
          },
        ],
      },
    });
  mockPost.mockResolvedValueOnce({
    data: { status: true, message: 'Success', data: [] },
  });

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
    await act(async () => {
      flow.handleLotSelection('LOT-1');
      await Promise.resolve();
    });
    await act(async () => flow.handleStkCountChange('25'));
    await act(async () => flow.handleSubmitFinish());

    expect(mockPost).toHaveBeenCalledWith('/smts/finish', {
      lotNumber: 'LOT-1',
      customer: 'Customer A',
      model: 'Variant A/Variant B/Variant C',
      stkCount: 25,
    });
    expect(flow.isSuccess).toBe(true);
  } finally {
    await act(async () => renderer?.unmount());
    jest.mocked(useFocusEffect).mockReset();
    mockGet.mockReset();
    mockPost.mockReset();
  }
});

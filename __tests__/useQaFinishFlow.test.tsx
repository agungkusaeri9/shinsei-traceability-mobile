import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { useKeyenceScanner } from '../src/hooks/useKeyenceScanner';
import { useQaFinishFlow } from '../src/features/qaAssy/hooks/useQaFinishFlow';
import { submitQaFinish } from '../src/features/qaAssy/services/qaAssyService';
import { fetchOrderLotsByLotNumber } from '../src/features/smt/services/smtService';

jest.mock('../src/hooks/useKeyenceScanner', () => ({
  useKeyenceScanner: jest.fn(),
}));
jest.mock('../src/features/qaAssy/services/qaAssyService', () => ({
  submitQaFinish: jest.fn(),
}));
jest.mock('../src/features/smt/services/smtService', () => ({
  fetchOrderLotsByLotNumber: jest.fn(),
}));
jest.mock('../src/services/toastService', () => ({
  showError: jest.fn(),
  showSuccess: jest.fn(),
}));

const mockUseKeyenceScanner = jest.mocked(useKeyenceScanner);
const mockSubmitQaFinish = jest.mocked(submitQaFinish);
const mockFetchOrderLots = jest.mocked(fetchOrderLotsByLotNumber);

describe('useQaFinishFlow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('menandai card box sebagai error ketika submit finish gagal', async () => {
    mockFetchOrderLots.mockResolvedValueOnce({
      status: true,
      message: 'Success',
      data: [{ id: 1, lotNumber: 'LOT-001' }],
    } as never);
    mockSubmitQaFinish.mockRejectedValueOnce(
      new Error('Box BOX-404 tidak ditemukan'),
    );

    let flow!: ReturnType<typeof useQaFinishFlow>;
    function TestFlow() {
      flow = useQaFinishFlow();
      return null;
    }

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    try {
      await act(async () => {
        renderer = ReactTestRenderer.create(<TestFlow />);
      });

      const getOnScan = () =>
        mockUseKeyenceScanner.mock.calls.at(-1)?.[0].onScan as (
          value: string,
        ) => Promise<void>;

      await act(async () => getOnScan()('LOT-001'));
      await act(async () => getOnScan()('BOX-404'));

      expect(mockSubmitQaFinish).toHaveBeenCalledWith({
        lotNumber: 'LOT-001',
        boxName: 'BOX-404',
      });
      expect(flow.scannedBox).toBe('BOX-404');
      expect(flow.boxError).toBe('Box BOX-404 tidak ditemukan');
      expect(flow.isSubmitting).toBe(false);
    } finally {
      await act(async () => renderer?.unmount());
    }
  });
});

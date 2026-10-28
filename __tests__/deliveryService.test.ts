import httpClient from '../src/services/httpClient';
import { API_ENDPOINTS } from '../src/services/api';
import { getPoNumbers } from '../src/features/delivery/services/deliveryService';

jest.mock('../src/services/httpClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockGet = jest.mocked(httpClient.get);

describe('deliveryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPoNumbers', () => {
    it('sends the PO search term using the Search query parameter', async () => {
      mockGet.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: [{ id: 1, poNumber: 'PO-2026-001' }],
        },
      });

      await expect(getPoNumbers(' po-2026 ')).resolves.toEqual([
        {
          id: 1,
          poNumber: 'PO-2026-001',
          createdAt: undefined,
          updatedAt: undefined,
        },
      ]);
      expect(mockGet).toHaveBeenCalledWith(API_ENDPOINTS.ORDER_POS, {
        params: { Search: 'po-2026' },
      });
    });

    it('loads PO numbers without query parameters when search is empty', async () => {
      mockGet.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: ['PO-001'],
        },
      });

      await expect(getPoNumbers()).resolves.toEqual([
        { id: 0, poNumber: 'PO-001' },
      ]);
      expect(mockGet).toHaveBeenCalledWith(API_ENDPOINTS.ORDER_POS, undefined);
    });

    it('propagates request errors without calling a fallback endpoint', async () => {
      mockGet.mockRejectedValueOnce(new Error('Network error'));

      await expect(getPoNumbers()).rejects.toThrow('Network error');
      expect(mockGet).toHaveBeenCalledTimes(1);
    });
  });
});

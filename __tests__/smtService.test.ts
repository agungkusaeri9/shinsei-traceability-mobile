import httpClient from '../src/services/httpClient';
import {
  fetchOrderLotsByLotNumber,
  fetchGroupedProductsByLotNumber,
  fetchOrderByLotAndProduct,
  fetchSmtProductById,
  finishSmt,
  submitSmt,
} from '../src/features/smt/services/smtService';

jest.mock('../src/services/httpClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockSmt = jest.mocked(httpClient.get);
const mockSmtPost = jest.mocked(httpClient.post);

describe('smtService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchOrderLotsByLotNumber', () => {
    it('should return product list for given lot number', async () => {
      mockSmt.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: [
            {
              id: 336,
              name: 'DENSO-4600-B-L5',
              code: 'PRO0000375',
              description: 'Imported summary',
              customerId: 2,
              customerName: 'PT. TOYO DENSO INDONESIA',
            },
          ],
        },
      });

      const res = await fetchOrderLotsByLotNumber('LOT-TEST-3');
      expect(res.status).toBe(true);
      expect(res.data.length).toBe(1);
      expect(res.data[0].id).toBe(336);
      expect(httpClient.get).toHaveBeenCalledWith('/orderlots/LOT-TEST-3');
    });

    it('should return error when lot number is not found', async () => {
      mockSmt.mockResolvedValue({
        data: {
          status: false,
          message: 'Order lot with number LOT-111111111 not found.',
        },
      });

      const res = await fetchOrderLotsByLotNumber('LOT-111111111');
      expect(res.status).toBe(false);
      expect(res.message).toBe(
        'Order lot with number LOT-111111111 not found.',
      );
      expect(httpClient.get).toHaveBeenCalledWith('/orderlots/LOT-111111111');
    });
  });

  describe('fetchGroupedProductsByLotNumber', () => {
    it('should return products grouped by code for SMT Finish', async () => {
      mockSmt.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: [
            {
              code: 'PRO0000375',
              customer: { id: 5, name: 'PT. DENSO MFG INDONESIA' },
              products: [
                {
                  id: 335,
                  name: 'DENSO-4600-A-L6',
                  code: 'PRO0000375',
                  quantity: 1000,
                },
              ],
            },
          ],
        },
      });

      const response = await fetchGroupedProductsByLotNumber('LOT TEST/3');

      expect(response.data[0].products[0].quantity).toBe(1000);
      expect(httpClient.get).toHaveBeenCalledWith(
        '/OrderLots/LOT%20TEST%2F3/products/grouped-by-code',
      );
    });
  });

  describe('fetchOrderByLotAndProduct', () => {
    it('should fetch order detail with lotNumber and productId query params', async () => {
      mockSmt.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: {
            customer: { id: 2, name: 'PT. TOYO DENSO INDONESIA' },
            product: { id: 336, name: 'DENSO-4600-B-L5' },
            pcbModelFace: 'A',
            details: [
              {
                productPartId: 55,
                inventoryCode: 'PDDM002026',
                partNumber: 'LTR18EZPJ680J',
                zNumber: 0,
                line: {},
                machine: {},
                stkList: ['STK-OLD-001'],
              },
            ],
          },
        },
      });

      const res = await fetchOrderByLotAndProduct('LOT-TEST-3', 336);
      expect(res.status).toBe(true);
      expect(res.data.product.id).toBe(336);
      expect(res.data.details[0].zNumber).toBe(0);
      expect(httpClient.get).toHaveBeenCalledWith('/orders/lot', {
        params: { lotNumber: 'LOT-TEST-3', productId: 336 },
      });
    });

    it('should return order not found error when lotNumber and productId do not match', async () => {
      mockSmt.mockResolvedValue({
        data: {
          status: false,
          message: 'Order not found.',
        },
      });

      const response = await fetchOrderByLotAndProduct('LOT-TEST-3', 999);
      expect(response.status).toBe(false);
      expect(response.message).toBe('Order not found.');
      expect(httpClient.get).toHaveBeenCalledWith('/orders/lot', {
        params: { lotNumber: 'LOT-TEST-3', productId: 999 },
      });
    });
  });

  describe('fetchSmtProductById', () => {
    it('should fetch product setup and parts by product id', async () => {
      mockSmt.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Product retrieved successfully',
          data: {
            id: 10,
            name: 'K59TM',
            parts: [
              {
                id: 70,
                name: 'LTR18EZPJ680J',
                code: 'PDDM002026',
                jetNumber: 0,
                lineId: 1,
                machineId: 1,
              },
            ],
          },
        },
      });

      const response = await fetchSmtProductById(10);

      expect(response.data.parts[0].jetNumber).toBe(0);
      expect(httpClient.get).toHaveBeenCalledWith('/Products/10');
    });
  });

  describe('finishSmt', () => {
    it('should submit print count with the selected lot and product', async () => {
      const payload = {
        lotNumber: 'LOT-TEST-3',
        model: 'DENSO-4600-B-L5',
        customer: 'PT. TOYO DENSO INDONESIA',
        stkCount: 25,
      };
      mockSmtPost.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: [],
        },
      });

      const response = await finishSmt(payload);

      expect(response.status).toBe(true);
      expect(httpClient.post).toHaveBeenCalledWith('/smts/finish', payload);
    });
  });

  describe('submitSmt', () => {
    it('should submit each batch with its product part', async () => {
      const payload = {
        lotNumber: 'LOT-1',
        productId: 20,
        productSelect: 'Example Product',
        items: [
          { partBatchId: 101, productPartId: 55 },
          { partBatchId: 102, productPartId: 56 },
        ],
      };
      mockSmtPost.mockResolvedValueOnce({
        data: {
          status: true,
          message: 'Success',
          data: { id: 1 },
        },
      });

      await submitSmt(payload);

      expect(httpClient.post).toHaveBeenCalledWith('/smts', payload);
    });
  });
});

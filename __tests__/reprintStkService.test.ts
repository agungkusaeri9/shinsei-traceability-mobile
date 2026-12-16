import httpClient from '../src/services/httpClient';
import { API_ENDPOINTS } from '../src/services/api';
import {
  fetchPrinterConfig,
  fetchReprintStks,
  getReprintRack,
  reprintStk,
} from '../src/features/warehouse/services/reprintStkService';
import type { ReprintStkItem } from '../src/features/warehouse/types';

jest.mock('../src/services/httpClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockGet = jest.mocked(httpClient.get);
const mockPost = jest.mocked(httpClient.post);

const item: ReprintStkItem = {
  id: 5332,
  stkNumber: 'STK202612160191',
  quantity: 3000,
  status: 'AVAILABLE',
  part: {
    id: 218,
    inventoryCode: 'PDDM002969',
    partNumber: 'KDZ TF TR33B',
    locations: [
      {
        id: 328,
        rack: 'RAK M',
        shelf: 'M 1',
        bin: '13',
        position: 'BACK',
      },
    ],
  },
};

describe('reprintStkService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requests page one without removing the pagination parameters', async () => {
    const pagination = {
      page: 1,
      limit: 20,
      totalPages: 2,
      total: 21,
      hasPreviousPage: false,
      hasNextPage: true,
    };
    mockGet.mockResolvedValueOnce({
      data: { status: true, message: 'Success', data: [item], pagination },
    });

    await expect(fetchReprintStks(2, 1)).resolves.toEqual({
      items: [item],
      pagination,
    });
    expect(mockGet).toHaveBeenCalledWith(API_ENDPOINTS.REPRINT_STKS, {
      params: {
        AreaId: 2,
        Action: 'Acceptance',
        Search: undefined,
        page: 1,
        limit: 20,
      },
    });
  });

  it('sends a trimmed search value with pagination', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        status: true,
        message: 'Success',
        data: [item],
        pagination: { hasNextPage: false },
      },
    });

    await fetchReprintStks(2, 2, '  STK202612160109  ');

    expect(mockGet).toHaveBeenCalledWith(API_ENDPOINTS.REPRINT_STKS, {
      params: {
        AreaId: 2,
        Action: 'Acceptance',
        Search: 'STK202612160109',
        page: 2,
        limit: 20,
      },
    });
  });

  it('loads the printer configuration by area', async () => {
    const config = {
      id: 2,
      ip: '192.168.10.59',
      areaId: 2,
      areaName: 'Warehouse 2',
    };
    mockGet.mockResolvedValueOnce({
      data: { status: true, message: 'Success', data: config },
    });

    await expect(fetchPrinterConfig(2)).resolves.toEqual(config);
    expect(mockGet).toHaveBeenCalledWith(`${API_ENDPOINTS.PRINTER_CONFIG}/2`);
  });

  it('submits the exact printer payload', async () => {
    const payload = {
      ip: '192.168.10.59',
      pddm: 'PDDM002969',
      partNo: 'KDZ TF TR33B',
      qty: '3000',
      rak: 'RAK M / M 1 / 13',
      stk: 'STK202612160191',
    };
    const response = { status: true, message: 'Printed', data: null };
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(reprintStk(payload)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith(
      API_ENDPOINTS.PRINTER_PART_ACCEPTANCE,
      payload,
    );
  });

  it('formats rack, shelf, and bin from the first location', () => {
    expect(getReprintRack(item)).toBe('RAK M / M 1 / 13');
    expect(
      getReprintRack({ ...item, part: { ...item.part, locations: [] } }),
    ).toBe('');
  });

  it('rejects a business error returned with HTTP success', async () => {
    mockPost.mockResolvedValueOnce({
      data: { status: false, message: 'Printer offline', data: null },
    });

    await expect(
      reprintStk({
        ip: '192.168.10.59',
        pddm: 'PDDM002969',
        partNo: 'KDZ TF TR33B',
        qty: '3000',
        rak: 'RAK M / M 1 / 13',
        stk: 'STK202612160191',
      }),
    ).rejects.toThrow('Printer offline');
  });
});

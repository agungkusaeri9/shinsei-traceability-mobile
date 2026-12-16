import httpClient from '../../../services/httpClient';
import { API_ENDPOINTS } from '../../../services/api';
import type { ApiResponse, Pagination } from '../../../types';
import type {
  PrinterConfig,
  ReprintStkItem,
  ReprintStkPayload,
} from '../types';

const REPRINT_PAGE_LIMIT = 20;

export interface ReprintStkPage {
  items: ReprintStkItem[];
  pagination?: Pagination;
}

export const fetchReprintStks = async (
  areaId: number,
  page = 1,
  search = '',
): Promise<ReprintStkPage> => {
  const response = await httpClient.get<ApiResponse<ReprintStkItem[]>>(
    API_ENDPOINTS.REPRINT_STKS,
    {
      params: {
        AreaId: areaId,
        Action: 'Acceptance',
        Search: search.trim() || undefined,
        page,
        limit: REPRINT_PAGE_LIMIT,
      },
    },
  );

  if (!response.data.status) {
    throw new Error(response.data.message || 'Gagal memuat daftar STK');
  }

  return {
    items: response.data.data,
    pagination: response.data.pagination,
  };
};

export const fetchPrinterConfig = async (
  areaId: number,
): Promise<PrinterConfig> => {
  const response = await httpClient.get<ApiResponse<PrinterConfig>>(
    `${API_ENDPOINTS.PRINTER_CONFIG}/${areaId}`,
  );
  if (!response.data.status) {
    throw new Error(
      response.data.message || 'Konfigurasi printer tidak ditemukan',
    );
  }
  return response.data.data;
};

export const reprintStk = async (
  payload: ReprintStkPayload,
): Promise<ApiResponse<unknown>> => {
  const response = await httpClient.post<ApiResponse<unknown>>(
    API_ENDPOINTS.PRINTER_PART_ACCEPTANCE,
    payload,
  );
  if (!response.data.status) {
    throw new Error(response.data.message || 'Gagal mencetak ulang STK');
  }
  return response.data;
};

export const getReprintRack = (item: ReprintStkItem): string => {
  const location = item.part.locations?.[0];
  if (!location) return '';

  return [location.rack, location.shelf, location.bin]
    .filter(Boolean)
    .join(' / ');
};

import httpClient from '../../../services/httpClient';
import { API_ENDPOINTS } from '../../../services/api';
import { extractStkNumber } from '../../../utils/barcode';
import type { ApiResponse } from '../../../types';
import type {
  OrderLotSearchResponse,
  OrderLotProduct,
  OrderLotsByLotResponse,
  OrderLotProductGroupsResponse,
  SmtAcceptanceResponse,
  SmtFinishPayload,
  SmtFinishResponse,
  SmtOrderResponse,
  SmtPayload,
  SmtResponse,
  SmtOrderData,
  SmtFinishDataItem,
  SmtAcceptanceData,
  SmtProductDetail,
  SmtProductDetailResponse,
} from '../types';

export const fetchSmtProductById = async (
  productId: number | string,
): Promise<SmtProductDetailResponse> => {
  const response = await httpClient.get<ApiResponse<SmtProductDetail>>(
    `${API_ENDPOINTS.PRODUCTS}/${productId}`,
  );
  return response.data;
};

// ─── Fetch Products for Order Lot Number ────────────────────────────────────

export const fetchOrderLotsByLotNumber = async (
  lotNumber: string,
): Promise<OrderLotsByLotResponse> => {
  const response = await httpClient.get<ApiResponse<OrderLotProduct[]>>(
    `${API_ENDPOINTS.ORDER_LOTS}/${lotNumber}`,
  );
  return response.data;
};

export const fetchGroupedProductsByLotNumber = async (
  lotNumber: string,
): Promise<OrderLotProductGroupsResponse> => {
  const encodedLotNumber = encodeURIComponent(lotNumber);
  const response = await httpClient.get<OrderLotProductGroupsResponse>(
    `${API_ENDPOINTS.ORDER_LOT_PRODUCTS_GROUPED}/${encodedLotNumber}/products/grouped-by-code`,
  );
  return response.data;
};

// ─── Fetch Order Details by Lot Number & Product ID ─────────────────────────

export const fetchOrderByLotAndProduct = async (
  lotNumber: string,
  productId: number | string,
): Promise<SmtOrderResponse> => {
  const response = await httpClient.get<ApiResponse<SmtOrderData>>(
    API_ENDPOINTS.ORDER_LOT,
    {
      params: { lotNumber, productId },
    },
  );
  return response.data;
};

// ─── Search Order Lots ──────────────────────────────────────────────────────

export const searchOrderLots = async (
  query: string = '',
  page: number = 1,
  limit: number = 20,
): Promise<OrderLotSearchResponse> => {
  const response = await httpClient.get<OrderLotSearchResponse>(
    API_ENDPOINTS.ORDER_LOTS_SEARCH,
    {
      params: { q: query, page, limit },
    },
  );
  return response.data;
};

// ─── Submit SMT ─────────────────────────────────────────────────────────────

export const submitSmt = async (data: SmtPayload): Promise<SmtResponse> => {
  const response = await httpClient.post<ApiResponse<SmtResponse>>(
    API_ENDPOINTS.SMTS,
    data,
  );
  return response.data.data;
};

// ─── Finish SMT ────────────────────────────────────────────────────────────

export const finishSmt = async (
  data: SmtFinishPayload,
): Promise<SmtFinishResponse> => {
  const response = await httpClient.post<ApiResponse<SmtFinishDataItem[]>>(
    API_ENDPOINTS.SMTS_FINISH,
    data,
  );
  return response.data;
};

// ─── Acceptance SMT ────────────────────────────────────────────────────────

export const submitSmtAcceptance = async (
  stkNumber: string,
): Promise<SmtAcceptanceResponse> => {
  const response = await httpClient.post<ApiResponse<SmtAcceptanceData>>(
    API_ENDPOINTS.SMTS_ACCEPTANCE,
    {
      stkNumber: extractStkNumber(stkNumber),
    },
  );
  if (response.data && response.data.status === false) {
    throw new Error(response.data.message || 'Gagal melakukan SMT Acceptance');
  }
  return response.data;
};

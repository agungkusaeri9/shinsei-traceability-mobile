import httpClient from './httpClient';
import { API_ENDPOINTS } from './api';
import type { ApiResponse, Pagination } from '../types';
import type {
  CombinedOrderRequirements,
  FetchOrdersParams,
  FetchOrderLotsParams,
  Order,
  OrderSummary,
  StockOutOrderLot,
} from '../features/warehouse/types';

/**
 * Throw when the API reports a failure inside the response body
 * (e.g. { status: false, message: 'Order not found.' }) so callers can show
 * the server message from their catch block.
 */
const unwrapOrderResponse = <T>(payload: any): T => {
  if (payload && typeof payload === 'object' && payload.status === false) {
    throw new Error(payload.message || 'Order tidak ditemukan');
  }
  return payload as T;
};

/**
 * Fetch a page of order summaries with optional filters.
 * @example fetchOrders({ status: 'created' })
 * @example fetchOrders({ status: 'submitted' })
 */
export const fetchOrders = async (
  params?: FetchOrdersParams,
): Promise<{ orders: OrderSummary[]; pagination?: Pagination }> => {
  const response = await httpClient.get<ApiResponse<OrderSummary[]>>(
    API_ENDPOINTS.ORDERS,
    { params },
  );
  if (response.data.status === false) {
    throw new Error(response.data.message || 'Gagal memuat data Order');
  }
  return {
    orders: unwrapOrderResponse<OrderSummary[]>(response.data.data),
    pagination: response.data.pagination,
  };
};

/**
 * Fetch a single order by ID (returns full order detail with orderItems)
 * @example fetchOrderById(21)
 */
export const fetchOrderById = async (id: number): Promise<Order> => {
  const response = await httpClient.get<ApiResponse<Order>>(
    `${API_ENDPOINTS.ORDERS}/${id}`,
  );
  return unwrapOrderResponse<Order>(response.data.data);
};

export const fetchOrdersByOrderNumbers = async (
  orderNumbers: string[],
): Promise<CombinedOrderRequirements> => {
  const query = orderNumbers
    .map(orderNumber => `orderNumbers=${encodeURIComponent(orderNumber)}`)
    .join('&');
  const { data: response } = await httpClient.get<
    ApiResponse<CombinedOrderRequirements>
  >(`${API_ENDPOINTS.ORDERS_BY_ORDER_NUMBERS}?${query}`);
  if (response.status === false) {
    throw new Error(response.message || 'Gagal memuat detail Order');
  }
  return response.data;
};

export const fetchOrderLots = async (
  params?: FetchOrderLotsParams,
): Promise<{ orderLots: StockOutOrderLot[]; pagination?: Pagination }> => {
  const response = await httpClient.get<ApiResponse<StockOutOrderLot[]>>(
    API_ENDPOINTS.ORDER_LOTS_LIST,
    { params },
  );
  if (response.data.status === false) {
    throw new Error(response.data.message || 'Gagal memuat data Lot Number');
  }
  return {
    orderLots: response.data.data,
    pagination: response.data.pagination,
  };
};

export const fetchOrdersByLotNumbers = async (
  lotNumbers: string[],
): Promise<CombinedOrderRequirements> => {
  const query = lotNumbers
    .map(lotNumber => `lotNumbers=${encodeURIComponent(lotNumber)}`)
    .join('&');
  const { data: response } = await httpClient.get<
    ApiResponse<CombinedOrderRequirements>
  >(`${API_ENDPOINTS.ORDERS_BY_LOT_NUMBERS}?${query}`);
  if (response.status === false) {
    throw new Error(response.message || 'Gagal memuat detail Lot Number');
  }
  return response.data;
};

import { useState, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useKeyenceScanner } from '../../../hooks/useKeyenceScanner';
import {
  showSuccess,
  showError,
  showInfo,
} from '../../../services/toastService';
import { getErrorMessage } from '../../../utils/errorMessage';
import { extractStkNumber } from '../../../utils/barcode';
import {
  fetchOrders,
  fetchOrdersByOrderNumbers,
  fetchStkData,
  submitMaterialFeedingByOrderNumbers,
} from '../services/warehouseService';
import type {
  CombinedOrderRequirements,
  OrderSummary,
  MissingPart,
  StockOutOrderStatus,
} from '../types';

const ORDER_PAGE_SIZE = 10;
const ORDER_SEARCH_DELAY_MS = 300;

export type StockOutStep = 'select_wo' | 'confirm_wo' | 'scanning' | 'finished';

type UseStockOutFlowOptions = {
  /** Called when the header back button is pressed on the first step. */
  onExit: () => void;
};

/**
 * Flow logic for StockOutScreen (select WO -> confirm -> scan STK -> finished).
 */
export const useStockOutFlow = ({ onExit }: UseStockOutFlowOptions) => {
  const [step, setStep] = useState<StockOutStep>('select_wo');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [orderStatuses, setOrderStatuses] = useState<StockOutOrderStatus[]>([
    'created',
  ]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [loadingMoreOrders, setLoadingMoreOrders] = useState(false);
  const [hasMoreOrders, setHasMoreOrders] = useState(false);
  const [loadMoreOrdersFailed, setLoadMoreOrdersFailed] = useState(false);
  const [selectedOrderNumbers, setSelectedOrderNumbers] = useState<string[]>(
    [],
  );
  const [requirements, setRequirements] =
    useState<CombinedOrderRequirements | null>(null);
  const [loadingOrderDetail, setLoadingOrderDetail] = useState(false);
  const [scannedStkNumbers, setScannedStkNumbers] = useState<Set<string>>(
    new Set(),
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scanSessionRef = useRef({
    pending: new Set<string>(),
    batches: new Map<string, number>(),
  });
  const submittingRef = useRef(false);
  const fetchingRef = useRef(false);
  const orderRequestIdRef = useRef(0);
  const loadingMoreOrdersRef = useRef(false);
  const nextOrderPagesRef = useRef(new Map<StockOutOrderStatus, number>());

  const loadOrders = useCallback(
    async (append: boolean) => {
      const pages = append
        ? Array.from(nextOrderPagesRef.current)
        : orderStatuses.map(status => [status, 1] as const);
      if (append && (loadingMoreOrdersRef.current || pages.length === 0)) {
        return;
      }

      const requestId = ++orderRequestIdRef.current;
      setLoadMoreOrdersFailed(false);
      if (append) {
        loadingMoreOrdersRef.current = true;
        setLoadingMoreOrders(true);
      } else {
        nextOrderPagesRef.current.clear();
        loadingMoreOrdersRef.current = false;
        setHasMoreOrders(false);
        setLoadingMoreOrders(false);
        setLoadingOrders(true);
      }

      try {
        const responses = await Promise.all(
          pages.map(async ([status, page]) => ({
            status,
            page,
            ...(await fetchOrders({
              status,
              page,
              limit: ORDER_PAGE_SIZE,
              search: orderSearch || undefined,
            })),
          })),
        );
        if (requestId !== orderRequestIdRef.current) return;

        const nextPages = new Map<StockOutOrderStatus, number>();
        for (const { status, page, pagination } of responses) {
          if (pagination?.hasNextPage) {
            nextPages.set(status, page + 1);
          }
        }
        nextOrderPagesRef.current = nextPages;
        setHasMoreOrders(nextPages.size > 0);
        setOrders(current => {
          const combined = new Map(
            (append ? current : []).map(order => [order.id, order]),
          );
          for (const response of responses) {
            for (const order of response.orders) {
              combined.set(order.id, order);
            }
          }
          return Array.from(combined.values());
        });
      } catch (error) {
        if (requestId !== orderRequestIdRef.current) return;
        setLoadMoreOrdersFailed(append);
        showError(getErrorMessage(error, 'Gagal memuat data Order'));
      } finally {
        if (requestId === orderRequestIdRef.current) {
          loadingMoreOrdersRef.current = false;
          setLoadingMoreOrders(false);
          setLoadingOrders(false);
        }
      }
    },
    [orderSearch, orderStatuses],
  );

  useFocusEffect(
    useCallback(() => {
      if (step !== 'select_wo') return;

      setOrders([]);
      setHasMoreOrders(false);
      setLoadMoreOrdersFailed(false);
      setLoadingMoreOrders(false);
      setLoadingOrders(true);
      let searchTimer: ReturnType<typeof setTimeout> | undefined;
      if (orderSearch) {
        searchTimer = setTimeout(() => loadOrders(false), ORDER_SEARCH_DELAY_MS);
      } else {
        loadOrders(false);
      }

      return () => {
        clearTimeout(searchTimer);
        orderRequestIdRef.current += 1;
        nextOrderPagesRef.current.clear();
        loadingMoreOrdersRef.current = false;
      };
    }, [loadOrders, orderSearch, step]),
  );

  const handleOrderSearchChange = (value: string) => {
    setOrderSearch(value.trim());
  };

  const handleLoadMoreOrders = () => {
    if (!loadingOrders) loadOrders(true);
  };

  const onRefresh = useCallback(async () => {
    if (loadingOrders) return;
    setRefreshing(true);
    await loadOrders(false);
    setRefreshing(false);
  }, [loadOrders, loadingOrders]);

  const handleToggleOrderStatus = (status: StockOutOrderStatus) => {
    setOrderStatuses(current =>
      current.includes(status)
        ? current.filter(item => item !== status)
        : [...current, status],
    );
  };

  // Build dropdown options from orders
  const orderDropdownOptions = orders.map(o => ({
    id: o.orderNumber,
    label: `${o.orderNumber} - ${o.customerName ?? 'N/A'}`,
  }));

  const handleSelectOrders = (orderNumbers: string[]) => {
    if (!fetchingRef.current) setSelectedOrderNumbers(orderNumbers);
  };

  const handleFetchOrder = async () => {
    if (fetchingRef.current) return;
    if (selectedOrderNumbers.length === 0) {
      showError('Pilih Order terlebih dahulu');
      return;
    }

    fetchingRef.current = true;
    setLoadingOrderDetail(true);
    try {
      const detail = await fetchOrdersByOrderNumbers(selectedOrderNumbers);
      const returnedOrders = new Set(
        detail.orders.map(order => order.orderNumber.toLowerCase()),
      );
      if (
        detail.orders.length !== selectedOrderNumbers.length ||
        selectedOrderNumbers.some(
          number => !returnedOrders.has(number.toLowerCase()),
        )
      ) {
        throw new Error('Detail untuk sebagian Order tidak ditemukan');
      }
      setRequirements(detail);
      setOrderSearch('');
      setStep('confirm_wo');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal memuat detail Order'));
    } finally {
      fetchingRef.current = false;
      setLoadingOrderDetail(false);
    }
  };

  const handleScanStk = async (value: string) => {
    const trimmed = extractStkNumber(value);
    if (!trimmed || !requirements || submittingRef.current) {
      return;
    }

    const matchedPart = requirements.availableParts.find(
      p => p.stkNumber?.trim().toLowerCase() === trimmed.toLowerCase(),
    );

    if (!matchedPart) {
      const isMissing = requirements.missingParts.some(
        p => p.partNumber?.trim().toLowerCase() === trimmed.toLowerCase(),
      );
      if (isMissing) {
        showError(`${trimmed} belum tersedia di gudang`);
      } else {
        showError(`${trimmed} tidak terdaftar dalam Order yang dipilih`);
      }
      return;
    }

    const { stkNumber } = matchedPart;
    const session = scanSessionRef.current;
    if (session.batches.has(stkNumber)) {
      showInfo(`${stkNumber} sudah di-scan sebelumnya`);
      return;
    }
    if (session.pending.has(stkNumber)) return;

    const partNumber = matchedPart.partNumber.trim().toLowerCase();
    let expectedStkNumber = stkNumber;
    let earliestKey = stkNumber.trim().toLowerCase();

    for (const part of requirements.availableParts) {
      if (
        !part.stkNumber ||
        part.partNumber.trim().toLowerCase() !== partNumber ||
        session.batches.has(part.stkNumber)
      ) {
        continue;
      }

      // The fixed-width YYYYMMDDXXXX format sorts by date, then sequence.
      const stkKey = part.stkNumber.trim().toLowerCase();
      if (stkKey && stkKey < earliestKey) {
        expectedStkNumber = part.stkNumber;
        earliestKey = stkKey;
      }
    }

    if (expectedStkNumber !== stkNumber) {
      const message = session.pending.has(expectedStkNumber)
        ? `Tunggu validasi ${expectedStkNumber} selesai, lalu scan ${stkNumber} lagi.`
        : `Scan ${expectedStkNumber} terlebih dahulu.`;
      showError(message, 'Urutan FIFO Stock Out');
      return;
    }

    session.pending.add(stkNumber);
    setPendingCount(session.pending.size);
    try {
      const response = await fetchStkData(stkNumber);
      if (scanSessionRef.current !== session) return;
      const batchId = response.data?.id;
      if (!response.status || !Number.isInteger(batchId) || batchId <= 0) {
        throw new Error(
          response.message || `Batch untuk ${stkNumber} tidak ditemukan`,
        );
      }
      session.batches.set(stkNumber, batchId);
      setScannedStkNumbers(new Set(session.batches.keys()));
      showSuccess(`${stkNumber} berhasil di-scan`);
    } catch (error) {
      if (scanSessionRef.current === session) {
        showError(
          getErrorMessage(error, `Gagal memuat batch untuk ${stkNumber}`),
        );
      }
    } finally {
      session.pending.delete(stkNumber);
      if (scanSessionRef.current === session)
        setPendingCount(session.pending.size);
    }
  };

  useKeyenceScanner({
    onScan: value => {
      if (step === 'scanning' && !isSubmitting) {
        handleScanStk(value);
      }
    },
  });

  const availableCount = requirements?.availableParts.length ?? 0;
  const missingParts: MissingPart[] = requirements?.missingParts ?? [];

  const handleStartScan = () => {
    setStep('scanning');
  };

  const handleSubmit = async () => {
    const { batches, pending } = scanSessionRef.current;
    if (!requirements || submittingRef.current || pending.size > 0) return;
    if (batches.size === 0) {
      showError('Belum ada STK yang di-scan');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await submitMaterialFeedingByOrderNumbers({
        orderNumbers: requirements.orders.map(order => order.orderNumber),
        processedDate: new Date().toISOString(),
        materialFeedingItems: Array.from(
          new Set(batches.values()),
          partBatchId => ({ partBatchId }),
        ),
      });
      showSuccess(
        `Stock Out untuk ${requirements.orders.length} Order berhasil diproses`,
        'Stock Out Berhasil',
      );
      setStep('finished');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal memproses Stock Out'));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    if (submittingRef.current) return;
    setStep('select_wo');
    setSelectedOrderNumbers([]);
    setRequirements(null);
    scanSessionRef.current = { pending: new Set(), batches: new Map() };
    setPendingCount(0);
    setScannedStkNumbers(new Set());
  };

  const handleBackToSelection = () => {
    setRequirements(null);
    setStep('select_wo');
  };

  const handleBackHeader = () => {
    if (fetchingRef.current || submittingRef.current) return;
    if (step === 'select_wo') {
      onExit();
    } else if (step === 'confirm_wo') {
      handleBackToSelection();
    } else {
      handleReset();
    }
  };

  const headerSubtitle =
    step === 'select_wo'
      ? 'Pilih Order'
      : step === 'confirm_wo'
      ? 'Konfirmasi Data'
      : step === 'scanning'
      ? 'Scan STK Number'
      : 'Selesai';

  return {
    step,
    loadingOrders,
    loadingMoreOrders,
    hasMoreOrders,
    loadMoreOrdersFailed,
    orderSearch,
    orderStatuses,
    selectedOrderNumbers,
    requirements,
    loadingOrderDetail,
    scannedStkNumbers,
    pendingCount,
    isSubmitting,
    refreshing,
    availableCount,
    missingParts,
    orderDropdownOptions,
    headerSubtitle,
    onRefresh,
    handleOrderSearchChange,
    handleLoadMoreOrders,
    handleToggleOrderStatus,
    handleSelectOrders,
    handleFetchOrder,
    handleStartScan,
    handleScanStk,
    handleSubmit,
    handleReset,
    handleBackToSelection,
    handleBackHeader,
  };
};

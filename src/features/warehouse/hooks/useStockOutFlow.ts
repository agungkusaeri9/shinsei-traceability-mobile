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
  fetchOrderLots,
  fetchOrdersByLotNumbers,
  fetchStkData,
  submitMaterialFeedingByOrderNumbers,
} from '../services/warehouseService';
import type {
  CombinedOrderRequirements,
  MissingPart,
  StockOutOrderLot,
} from '../types';

const ORDER_LOT_PAGE_SIZE = 10;
const ORDER_LOT_SEARCH_DELAY_MS = 300;

export type StockOutStep =
  | 'select_lot'
  | 'confirm_lot'
  | 'scanning'
  | 'finished';

type UseStockOutFlowOptions = {
  /** Called when the header back button is pressed on the first step. */
  onExit: () => void;
};

/**
 * Flow logic for StockOutScreen (select lot -> confirm -> scan STK -> finished).
 */
export const useStockOutFlow = ({ onExit }: UseStockOutFlowOptions) => {
  const [step, setStep] = useState<StockOutStep>('select_lot');
  const [orderLots, setOrderLots] = useState<StockOutOrderLot[]>([]);
  const [loadingOrderLots, setLoadingOrderLots] = useState(false);
  const [orderLotSearch, setOrderLotSearch] = useState('');
  const [loadingMoreOrderLots, setLoadingMoreOrderLots] = useState(false);
  const [hasMoreOrderLots, setHasMoreOrderLots] = useState(false);
  const [loadMoreOrderLotsFailed, setLoadMoreOrderLotsFailed] = useState(false);
  const [selectedLotNumbers, setSelectedLotNumbers] = useState<string[]>([]);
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
  const orderLotRequestIdRef = useRef(0);
  const loadingMoreOrderLotsRef = useRef(false);
  const nextOrderLotPageRef = useRef<number | null>(null);

  const loadOrderLots = useCallback(
    async (append: boolean) => {
      const page = append ? nextOrderLotPageRef.current : 1;
      if (page === null || (append && loadingMoreOrderLotsRef.current)) {
        return;
      }

      const requestId = ++orderLotRequestIdRef.current;
      setLoadMoreOrderLotsFailed(false);
      if (append) {
        loadingMoreOrderLotsRef.current = true;
        setLoadingMoreOrderLots(true);
      } else {
        nextOrderLotPageRef.current = null;
        loadingMoreOrderLotsRef.current = false;
        setHasMoreOrderLots(false);
        setLoadingMoreOrderLots(false);
        setLoadingOrderLots(true);
      }

      try {
        const response = await fetchOrderLots({
          page,
          limit: ORDER_LOT_PAGE_SIZE,
          search: orderLotSearch || undefined,
        });
        if (requestId !== orderLotRequestIdRef.current) return;

        nextOrderLotPageRef.current = response.pagination?.hasNextPage
          ? page + 1
          : null;
        setHasMoreOrderLots(nextOrderLotPageRef.current !== null);
        setOrderLots(current => {
          const combined = new Map(
            (append ? current : []).map(orderLot => [orderLot.id, orderLot]),
          );
          for (const orderLot of response.orderLots) {
            combined.set(orderLot.id, orderLot);
          }
          return Array.from(combined.values());
        });
      } catch (error) {
        if (requestId !== orderLotRequestIdRef.current) return;
        setLoadMoreOrderLotsFailed(append);
        showError(getErrorMessage(error, 'Gagal memuat data Lot Number'));
      } finally {
        if (requestId === orderLotRequestIdRef.current) {
          loadingMoreOrderLotsRef.current = false;
          setLoadingMoreOrderLots(false);
          setLoadingOrderLots(false);
        }
      }
    },
    [orderLotSearch],
  );

  useFocusEffect(
    useCallback(() => {
      if (step !== 'select_lot') return;

      setOrderLots([]);
      setHasMoreOrderLots(false);
      setLoadMoreOrderLotsFailed(false);
      setLoadingMoreOrderLots(false);
      setLoadingOrderLots(true);
      let searchTimer: ReturnType<typeof setTimeout> | undefined;
      if (orderLotSearch) {
        searchTimer = setTimeout(
          () => loadOrderLots(false),
          ORDER_LOT_SEARCH_DELAY_MS,
        );
      } else {
        loadOrderLots(false);
      }

      return () => {
        clearTimeout(searchTimer);
        orderLotRequestIdRef.current += 1;
        nextOrderLotPageRef.current = null;
        loadingMoreOrderLotsRef.current = false;
      };
    }, [loadOrderLots, orderLotSearch, step]),
  );

  const handleOrderLotSearchChange = (value: string) => {
    setOrderLotSearch(value.trim());
  };

  const handleLoadMoreOrderLots = () => {
    if (!loadingOrderLots) loadOrderLots(true);
  };

  const onRefresh = useCallback(async () => {
    if (loadingOrderLots) return;
    setRefreshing(true);
    await loadOrderLots(false);
    setRefreshing(false);
  }, [loadOrderLots, loadingOrderLots]);

  const orderLotDropdownOptions = orderLots.map(orderLot => ({
    id: orderLot.lotNumber,
    label: `${orderLot.lotNumber} - ${
      orderLot.products[0]?.customerName ?? 'N/A'
    }`,
  }));

  const handleSelectOrderLots = (lotNumbers: string[]) => {
    if (!fetchingRef.current) setSelectedLotNumbers(lotNumbers);
  };

  const handleFetchOrderLots = async () => {
    if (fetchingRef.current) return;
    if (selectedLotNumbers.length === 0) {
      showError('Pilih Lot Number terlebih dahulu');
      return;
    }

    fetchingRef.current = true;
    setLoadingOrderDetail(true);
    try {
      const detail = await fetchOrdersByLotNumbers(selectedLotNumbers);
      const returnedLotNumbers = new Set(
        detail.orders.map(order => order.lotNumber.toLowerCase()),
      );
      if (
        selectedLotNumbers.some(
          lotNumber => !returnedLotNumbers.has(lotNumber.toLowerCase()),
        )
      ) {
        throw new Error('Detail untuk sebagian Lot Number tidak ditemukan');
      }
      setRequirements(detail);
      setOrderLotSearch('');
      setStep('confirm_lot');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal memuat detail Lot Number'));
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
        `Stock Out untuk ${selectedLotNumbers.length} Lot Number berhasil diproses`,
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
    setStep('select_lot');
    setSelectedLotNumbers([]);
    setRequirements(null);
    scanSessionRef.current = { pending: new Set(), batches: new Map() };
    setPendingCount(0);
    setScannedStkNumbers(new Set());
  };

  const handleBackToSelection = () => {
    setRequirements(null);
    setStep('select_lot');
  };

  const handleBackHeader = () => {
    if (fetchingRef.current || submittingRef.current) return;
    if (step === 'select_lot') {
      onExit();
    } else if (step === 'confirm_lot') {
      handleBackToSelection();
    } else {
      handleReset();
    }
  };

  const headerSubtitle =
    step === 'select_lot'
      ? 'Pilih Lot Number'
      : step === 'confirm_lot'
      ? 'Konfirmasi Data'
      : step === 'scanning'
      ? 'Scan STK Number'
      : 'Selesai';

  return {
    step,
    loadingOrderLots,
    loadingMoreOrderLots,
    hasMoreOrderLots,
    loadMoreOrderLotsFailed,
    orderLotSearch,
    selectedLotNumbers,
    requirements,
    loadingOrderDetail,
    scannedStkNumbers,
    pendingCount,
    isSubmitting,
    refreshing,
    availableCount,
    missingParts,
    orderLotDropdownOptions,
    headerSubtitle,
    onRefresh,
    handleOrderLotSearchChange,
    handleLoadMoreOrderLots,
    handleSelectOrderLots,
    handleFetchOrderLots,
    handleStartScan,
    handleScanStk,
    handleSubmit,
    handleReset,
    handleBackToSelection,
    handleBackHeader,
  };
};

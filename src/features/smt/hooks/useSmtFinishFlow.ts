import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { showError, showSuccess } from '../../../services/toastService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  fetchOrderLotsByLotNumber,
  finishSmt,
  searchOrderLots,
} from '../services/smtService';
import type { OrderLotItem, OrderLotProduct } from '../types';

const ORDER_LOT_PAGE_SIZE = 20;
const ORDER_LOT_SEARCH_DELAY_MS = 300;

export const useSmtFinishFlow = () => {
  const [orderLots, setOrderLots] = useState<OrderLotItem[]>([]);
  const [loadingLots, setLoadingLots] = useState(false);
  const [loadingMoreLots, setLoadingMoreLots] = useState(false);
  const [hasMoreLots, setHasMoreLots] = useState(false);
  const [loadMoreLotsFailed, setLoadMoreLotsFailed] = useState(false);
  const [lotSearch, setLotSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLotNumber, setSelectedLotNumber] = useState<string | null>(
    null,
  );
  const [availableProducts, setAvailableProducts] = useState<OrderLotProduct[]>(
    [],
  );
  const [selectedProduct, setSelectedProduct] =
    useState<OrderLotProduct | null>(null);
  const [printCount, setPrintCount] = useState('');
  const [printCountError, setPrintCountError] = useState<string | undefined>();
  const [loadingOrderDetail, setLoadingOrderDetail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const submitBusyRef = useRef(false);
  const lotRequestIdRef = useRef(0);
  const loadingMoreLotsRef = useRef(false);
  const nextLotPageRef = useRef<number | null>(null);

  const loadOrderLots = useCallback(
    async (append: boolean) => {
      const page = append ? nextLotPageRef.current : 1;
      if (page === null || (append && loadingMoreLotsRef.current)) return;

      const requestId = ++lotRequestIdRef.current;
      setLoadMoreLotsFailed(false);
      if (append) {
        loadingMoreLotsRef.current = true;
        setLoadingMoreLots(true);
      } else {
        nextLotPageRef.current = null;
        loadingMoreLotsRef.current = false;
        setHasMoreLots(false);
        setLoadingMoreLots(false);
        setLoadingLots(true);
      }

      try {
        const response = await searchOrderLots(
          lotSearch,
          page,
          ORDER_LOT_PAGE_SIZE,
        );
        if (requestId !== lotRequestIdRef.current) return;

        nextLotPageRef.current = response.pagination?.hasNextPage
          ? page + 1
          : null;
        setHasMoreLots(nextLotPageRef.current !== null);
        setOrderLots(current => {
          const combined = new Map(
            (append ? current : []).map(item => [item.lotNumber, item]),
          );
          for (const item of Array.isArray(response.data)
            ? response.data
            : []) {
            combined.set(item.lotNumber, item);
          }
          return Array.from(combined.values());
        });
      } catch (error) {
        if (requestId !== lotRequestIdRef.current) return;
        setLoadMoreLotsFailed(append);
        showError(getErrorMessage(error, 'Gagal memuat data Order Lot'));
      } finally {
        if (requestId === lotRequestIdRef.current) {
          loadingMoreLotsRef.current = false;
          setLoadingMoreLots(false);
          setLoadingLots(false);
        }
      }
    },
    [lotSearch],
  );

  useFocusEffect(
    useCallback(() => {
      setOrderLots([]);
      setHasMoreLots(false);
      setLoadMoreLotsFailed(false);
      setLoadingMoreLots(false);
      setLoadingLots(true);

      const timer = lotSearch
        ? setTimeout(() => loadOrderLots(false), ORDER_LOT_SEARCH_DELAY_MS)
        : undefined;
      if (!lotSearch) loadOrderLots(false);

      return () => {
        clearTimeout(timer);
        lotRequestIdRef.current += 1;
        nextLotPageRef.current = null;
        loadingMoreLotsRef.current = false;
      };
    }, [loadOrderLots, lotSearch]),
  );

  const onRefresh = useCallback(async () => {
    if (loadingLots) return;
    setRefreshing(true);
    await loadOrderLots(false);
    setRefreshing(false);
  }, [loadOrderLots, loadingLots]);

  const handleLotSearchChange = useCallback((value: string) => {
    setLotSearch(value.trim());
  }, []);

  const handleLoadMoreLots = useCallback(() => {
    if (!loadingLots) loadOrderLots(true);
  }, [loadOrderLots, loadingLots]);

  const lotOptions = useMemo(
    () =>
      orderLots.map(item => {
        const lotNumber = item.lotNumber || String(item.id || '');
        const metadata = [item.customerName, item.productName]
          .filter(Boolean)
          .join(' - ');
        return {
          id: lotNumber,
          label: metadata ? `${lotNumber} (${metadata})` : lotNumber,
        };
      }),
    [orderLots],
  );

  const productOptions = useMemo(
    () =>
      availableProducts.map(product => ({
        id: String(product.id),
        label: `${product.name} (${product.code})`,
      })),
    [availableProducts],
  );

  const clearSelection = useCallback(() => {
    setSelectedLotNumber(null);
    setAvailableProducts([]);
    setSelectedProduct(null);
    setPrintCount('');
    setPrintCountError(undefined);
  }, []);

  const handleSelectLot = useCallback(
    async (lotNumber: string) => {
      if (!lotNumber) {
        clearSelection();
        return;
      }

      setSelectedLotNumber(lotNumber);
      setAvailableProducts([]);
      setSelectedProduct(null);
      setPrintCount('');
      setPrintCountError(undefined);
      setLoadingOrderDetail(true);
      try {
        const response = await fetchOrderLotsByLotNumber(lotNumber);
        if (
          !response.status ||
          !Array.isArray(response.data) ||
          response.data.length === 0
        ) {
          showError(response.message || 'Detail Order Lot tidak ditemukan');
          clearSelection();
          return;
        }

        setAvailableProducts(response.data);
        setSelectedProduct(response.data[0]);
      } catch (error) {
        showError(getErrorMessage(error, 'Gagal mengambil detail Order Lot'));
        clearSelection();
      } finally {
        setLoadingOrderDetail(false);
      }
    },
    [clearSelection],
  );

  const handleLotSelection = useCallback(
    (lotNumber: string) => {
      handleSelectLot(lotNumber).catch(() => undefined);
    },
    [handleSelectLot],
  );

  const handleProductSelection = useCallback(
    (productId: string) => {
      const product = availableProducts.find(
        item => String(item.id) === productId,
      );
      if (product) {
        setSelectedProduct(product);
      }
    },
    [availableProducts],
  );

  const handlePrintCountChange = useCallback((value: string) => {
    setPrintCount(value.replace(/\D/g, ''));
    setPrintCountError(undefined);
  }, []);

  const handleSubmitFinish = useCallback(async () => {
    if (submitBusyRef.current) {
      return;
    }
    if (!selectedLotNumber || !selectedProduct) {
      showError('Pilih Lot Number terlebih dahulu');
      return;
    }

    if (!printCount.trim()) {
      setPrintCountError('Print Count wajib diisi');
      showError('Print Count wajib diisi');
      return;
    }

    const parsedPrintCount = Number(printCount);
    if (!Number.isSafeInteger(parsedPrintCount) || parsedPrintCount < 1) {
      setPrintCountError('Print Count minimal 1');
      showError('Print Count tidak valid');
      return;
    }

    submitBusyRef.current = true;
    setIsSubmitting(true);
    try {
      await finishSmt({
        lotNumber: selectedLotNumber,
        model: selectedProduct.name || '',
        customer: selectedProduct.customerName || '',
        printCount: parsedPrintCount,
      });
      showSuccess(`Finish SMT Lot ${selectedLotNumber} berhasil`, 'SMT Finish');
      setIsSuccess(true);
    } catch (error) {
      showError(
        getErrorMessage(error, 'Gagal menyelesaikan proses SMT Finish'),
      );
    } finally {
      submitBusyRef.current = false;
      setIsSubmitting(false);
    }
  }, [printCount, selectedLotNumber, selectedProduct]);

  const handleReset = useCallback(() => {
    setIsSuccess(false);
    clearSelection();
    if (lotSearch) {
      setLotSearch('');
    } else {
      loadOrderLots(false).catch(() => undefined);
    }
  }, [clearSelection, loadOrderLots, lotSearch]);

  return {
    loadingLots,
    loadingMoreLots,
    hasMoreLots,
    loadMoreLotsFailed,
    lotSearch,
    refreshing,
    selectedLotNumber,
    availableProducts,
    selectedProduct,
    printCount,
    printCountError,
    loadingOrderDetail,
    isSubmitting,
    isSuccess,
    lotOptions,
    productOptions,
    onRefresh,
    handleLotSearchChange,
    handleLoadMoreLots,
    handleLotSelection,
    handleProductSelection,
    handlePrintCountChange,
    handleSubmitFinish,
    handleReset,
  };
};

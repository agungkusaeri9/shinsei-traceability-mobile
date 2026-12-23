import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { showError, showSuccess } from '../../../services/toastService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  fetchGroupedProductsByLotNumber,
  finishSmt,
  searchOrderLots,
} from '../services/smtService';
import type { OrderLotItem, OrderLotProductGroup } from '../types';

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
  const [productGroups, setProductGroups] = useState<OrderLotProductGroup[]>(
    [],
  );
  const [stkCount, setStkCount] = useState('');
  const [stkCountError, setStkCountError] = useState<string | undefined>();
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

  const clearSelection = useCallback(() => {
    setSelectedLotNumber(null);
    setProductGroups([]);
    setStkCount('');
    setStkCountError(undefined);
  }, []);

  const handleSelectLot = useCallback(
    async (lotNumber: string) => {
      if (!lotNumber) {
        clearSelection();
        return;
      }

      setSelectedLotNumber(lotNumber);
      setProductGroups([]);
      setStkCount('');
      setStkCountError(undefined);
      setLoadingOrderDetail(true);
      try {
        const response = await fetchGroupedProductsByLotNumber(lotNumber);
        if (
          !response.status ||
          !Array.isArray(response.data) ||
          response.data.length === 0 ||
          response.data.every(group => group.products.length === 0)
        ) {
          showError(response.message || 'Product Order Lot tidak ditemukan');
          clearSelection();
          return;
        }

        setProductGroups(response.data);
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

  const handleStkCountChange = useCallback((value: string) => {
    setStkCount(value.replace(/\D/g, ''));
    setStkCountError(undefined);
  }, []);

  const handleSubmitFinish = useCallback(async () => {
    if (submitBusyRef.current) {
      return;
    }
    if (!selectedLotNumber || productGroups.length === 0) {
      showError('Pilih Lot Number terlebih dahulu');
      return;
    }

    if (!stkCount.trim()) {
      setStkCountError('STK Count wajib diisi');
      showError('STK Count wajib diisi');
      return;
    }

    const parsedStkCount = Number(stkCount);
    if (!Number.isSafeInteger(parsedStkCount) || parsedStkCount < 1) {
      setStkCountError('STK Count minimal 1');
      showError('STK Count tidak valid');
      return;
    }

    const model = productGroups
      .flatMap(group => group.products)
      .map(product => product.name)
      .join('/');
    const customer = productGroups[0]?.customer.name ?? '';

    submitBusyRef.current = true;
    setIsSubmitting(true);
    try {
      await finishSmt({
        lotNumber: selectedLotNumber,
        model,
        customer,
        stkCount: parsedStkCount,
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
  }, [productGroups, selectedLotNumber, stkCount]);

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
    productGroups,
    stkCount,
    stkCountError,
    loadingOrderDetail,
    isSubmitting,
    isSuccess,
    lotOptions,
    onRefresh,
    handleLotSearchChange,
    handleLoadMoreLots,
    handleLotSelection,
    handleStkCountChange,
    handleSubmitFinish,
    handleReset,
  };
};

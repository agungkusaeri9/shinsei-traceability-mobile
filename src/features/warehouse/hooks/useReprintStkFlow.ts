import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../../utils/errorMessage';
import { showError, showSuccess } from '../../../services/toastService';
import { fetchAreas } from '../services/partAcceptanceService';
import {
  fetchPrinterConfig,
  fetchReprintStks,
  getReprintRack,
  reprintStk,
} from '../services/reprintStkService';
import type { AreaItem, PrinterConfig, ReprintStkItem } from '../types';

const WAREHOUSE_AREAS = ['warehouse 1', 'warehouse 2', 'receiving'];
const DEFAULT_AREA_NAME = 'warehouse 2';
const SEARCH_DEBOUNCE_MS = 500;

export const useReprintStkFlow = () => {
  const [areas, setAreas] = useState<AreaItem[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [showAreaDropdown, setShowAreaDropdown] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [items, setItems] = useState<ReprintStkItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<ReprintStkItem | null>(null);
  const [printerConfig, setPrinterConfig] = useState<PrinterConfig | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nextPageRef = useRef<number | null>(null);
  const activeAreaIdRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const loadAreas = async () => {
      try {
        const areaData = await fetchAreas();
        const warehouseAreas = areaData.filter(area =>
          WAREHOUSE_AREAS.some(name =>
            (area.name || '').toLowerCase().includes(name),
          ),
        );
        setAreas(warehouseAreas);

        const defaultArea = warehouseAreas.find(area =>
          area.name.toLowerCase().includes(DEFAULT_AREA_NAME),
        );
        setSelectedAreaId(defaultArea?.id ?? warehouseAreas[0]?.id ?? null);
      } catch (error) {
        showError(getErrorMessage(error, 'Gagal memuat daftar area'));
      }
    };

    loadAreas().catch(() => undefined);
  }, []);

  const loadPrinterConfig = useCallback(async (areaId: number) => {
    setPrinterConfig(null);
    try {
      const config = await fetchPrinterConfig(areaId);
      if (activeAreaIdRef.current === areaId) {
        setPrinterConfig(config);
      }
    } catch (error) {
      if (activeAreaIdRef.current === areaId) {
        showError(
          getErrorMessage(error, 'Konfigurasi printer tidak ditemukan'),
        );
      }
    }
  }, []);

  const loadItems = useCallback(
    async (
      areaId: number,
      page: number,
      append: boolean,
      searchValue: string,
    ) => {
      const requestId = ++requestIdRef.current;
      append ? setIsLoadingMore(true) : setIsLoading(true);

      try {
        const result = await fetchReprintStks(areaId, page, searchValue);
        if (
          requestId !== requestIdRef.current ||
          activeAreaIdRef.current !== areaId
        ) {
          return;
        }

        setItems(current => {
          if (!append) return result.items;

          const existingIds = new Set(current.map(item => item.id));
          return [
            ...current,
            ...result.items.filter(item => !existingIds.has(item.id)),
          ];
        });
        nextPageRef.current = result.pagination?.hasNextPage ? page + 1 : null;
      } catch (error) {
        if (activeAreaIdRef.current === areaId) {
          showError(getErrorMessage(error, 'Gagal memuat daftar STK'));
        }
      } finally {
        if (requestId === requestIdRef.current) {
          append ? setIsLoadingMore(false) : setIsLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!selectedAreaId) return;

    activeAreaIdRef.current = selectedAreaId;
    loadPrinterConfig(selectedAreaId).catch(() => undefined);
  }, [loadPrinterConfig, selectedAreaId]);

  useEffect(() => {
    if (!selectedAreaId) return;

    activeAreaIdRef.current = selectedAreaId;
    nextPageRef.current = null;
    setItems([]);
    setSelectedItem(null);
    loadItems(selectedAreaId, 1, false, debouncedSearch).catch(() => undefined);
  }, [debouncedSearch, loadItems, selectedAreaId]);

  const handleSelectArea = useCallback((areaId: number | null) => {
    if (!areaId) return;
    setSelectedAreaId(areaId);
    setShowAreaDropdown(false);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!selectedAreaId || isLoading || isLoadingMore || !nextPageRef.current) {
      return;
    }

    loadItems(selectedAreaId, nextPageRef.current, true, debouncedSearch).catch(
      () => undefined,
    );
  }, [debouncedSearch, isLoading, isLoadingMore, loadItems, selectedAreaId]);

  const handleRefresh = useCallback(async () => {
    if (!selectedAreaId || isRefreshing) return;

    setIsRefreshing(true);
    nextPageRef.current = null;
    setSelectedItem(null);
    try {
      await Promise.all([
        loadItems(selectedAreaId, 1, false, debouncedSearch),
        loadPrinterConfig(selectedAreaId),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [
    debouncedSearch,
    isRefreshing,
    loadItems,
    loadPrinterConfig,
    selectedAreaId,
  ]);

  const handleSubmit = useCallback(async () => {
    if (!selectedItem) {
      showError('Pilih satu STK terlebih dahulu');
      return;
    }
    if (!printerConfig?.ip) {
      showError('IP printer untuk area ini tidak tersedia');
      return;
    }

    const rack = getReprintRack(selectedItem);
    if (!rack) {
      showError('Lokasi rack STK tidak tersedia');
      return;
    }

    setIsSubmitting(true);
    try {
      await reprintStk({
        ip: printerConfig.ip,
        pddm: selectedItem.part.inventoryCode,
        partNo: selectedItem.part.partNumber,
        qty: String(selectedItem.quantity),
        rak: rack,
        stk: selectedItem.stkNumber,
      });
      showSuccess(`STK ${selectedItem.stkNumber} berhasil dicetak ulang`);
      setSelectedItem(null);
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mencetak ulang STK'));
    } finally {
      setIsSubmitting(false);
    }
  }, [printerConfig, selectedItem]);

  return {
    areas,
    selectedAreaId,
    showAreaDropdown,
    setShowAreaDropdown,
    search,
    setSearch,
    items,
    selectedItem,
    printerConfig,
    isLoading,
    isLoadingMore,
    isRefreshing,
    isSubmitting,
    handleSelectArea,
    handleSelectItem: setSelectedItem,
    handleLoadMore,
    handleRefresh,
    handleSubmit,
  };
};

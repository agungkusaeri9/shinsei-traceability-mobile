import { useCallback, useRef, useState } from 'react';

import { useKeyenceScanner } from '../../../hooks/useKeyenceScanner';
import { showError, showSuccess } from '../../../services/toastService';
import { extractStkNumber } from '../../../utils/barcode';
import { getErrorMessage } from '../../../utils/errorMessage';
import { fetchStkData } from '../../warehouse/services/warehouseService';
import type { StkData } from '../../warehouse/types';
import {
  fetchOrderByLotAndProduct,
  fetchOrderLotsByLotNumber,
  submitSmt,
} from '../services/smtService';
import type { OrderLotProduct, SmtOrderData } from '../types';
import {
  isSamePart,
  isStkListed,
  isValidZNumber,
} from '../utils/partChangingValidation';

export type SmtPartChangingStep =
  | 'scan_lot'
  | 'select_product'
  | 'empty_details'
  | 'scan_product'
  | 'scan_line'
  | 'scan_machine'
  | 'scan_old_stk'
  | 'scan_new_stk'
  | 'input_z_number'
  | 'part_confirmed'
  | 'finished';

export type PartChangeItem = {
  productPartId: number;
  inventoryCode: string;
  partNumber: string;
  zNumber: number;
  stkList?: string[];
  lineId?: number;
  machineId?: number;
  machineName?: string;
  lineName?: string;
  replaced: boolean;
  replacedStk?: string;
  replacedWithStk?: string;
  partBatchId?: number;
  enteredZNumber?: string;
};

type PartChangeStation = {
  id?: number;
  name?: string;
};

type PendingOldStkSelection = {
  stkNumber: string;
  itemIndices: number[];
};

const normalizeValue = (value: string) => value.trim().toLowerCase();

const matchesStation = (
  value: string,
  stationName?: string,
  stationId?: number,
) =>
  Boolean(
    stationName && normalizeValue(stationName) === normalizeValue(value),
  ) ||
  (stationId != null && String(stationId) === value);

const isSelectedStation = (
  stationName: string | undefined,
  stationId: number | undefined,
  selectedStation: PartChangeStation | null,
) =>
  selectedStation?.id != null
    ? stationId === selectedStation.id
    : Boolean(
        selectedStation?.name &&
          stationName &&
          normalizeValue(stationName) === normalizeValue(selectedStation.name),
      );

export const useSmtPartChangingFlow = () => {
  const scanBusyRef = useRef(false);

  const [step, setStep] = useState<SmtPartChangingStep>('scan_lot');
  const [lotNumber, setLotNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableProducts, setAvailableProducts] = useState<OrderLotProduct[]>(
    [],
  );
  const [orderData, setOrderData] = useState<SmtOrderData | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [productSelect, setProductSelect] = useState('');
  const [partChangeItems, setPartChangeItems] = useState<PartChangeItem[]>([]);
  const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(
    null,
  );
  const [selectedLine, setSelectedLine] = useState<PartChangeStation | null>(
    null,
  );
  const [selectedMachine, setSelectedMachine] =
    useState<PartChangeStation | null>(null);
  const [selectedItemForModal, setSelectedItemForModal] =
    useState<PartChangeItem | null>(null);
  const [pendingOldStkSelection, setPendingOldStkSelection] =
    useState<PendingOldStkSelection | null>(null);

  const handleScanLotNumber = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }

    setLotNumber(trimmed);
    setIsLoading(true);
    try {
      const response = await fetchOrderLotsByLotNumber(trimmed);
      if (response.status && response.data.length > 0) {
        setAvailableProducts(response.data);
        showSuccess(`Lot number ${trimmed} ditemukan`);
        setStep('select_product');
        return;
      }

      showError(
        response.message || `Order lot with number ${trimmed} not found.`,
      );
    } catch (error) {
      showError(
        getErrorMessage(error, `Order lot with number ${trimmed} not found.`),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectProduct = async (product: OrderLotProduct) => {
    setIsLoading(true);
    try {
      const response = await fetchOrderByLotAndProduct(lotNumber, product.id);
      if (response.status && response.data) {
        setOrderData(response.data);
        setSelectedProductId(product.id);

        if (
          !Array.isArray(response.data.details) ||
          response.data.details.length === 0
        ) {
          showError('Detail order SMT tidak tersedia untuk product ini');
          setStep('empty_details');
          return;
        }

        showSuccess(`Product ${product.name} dipilih`);
        setStep('scan_product');
        return;
      }

      showError(response.message || 'Detail order tidak ditemukan');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mengambil detail order'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanProductSelect = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || !orderData) {
      return;
    }

    setProductSelect(trimmed);
    showSuccess(`Product Select: ${trimmed}`);
    setPartChangeItems(
      orderData.details.map(detail => ({
        productPartId: detail.productPartId,
        inventoryCode: detail.inventoryCode,
        partNumber: detail.partNumber || '-',
        zNumber: detail.zNumber,
        stkList: detail.stkList || [],
        lineId: detail.line?.id,
        machineId: detail.machine?.id,
        lineName: detail.line?.name,
        machineName: detail.machine?.name,
        replaced: false,
      })),
    );
    setSelectedItemIndex(null);
    setSelectedLine(null);
    setSelectedMachine(null);
    setStep('scan_line');
  };

  const selectPartForChange = (itemIndex: number, stkNumber: string) => {
    const matchedItem = partChangeItems[itemIndex];
    if (!matchedItem) {
      showError('Part yang dipilih tidak ditemukan');
      return;
    }

    setSelectedItemIndex(itemIndex);
    setPartChangeItems(previous => {
      const next = [...previous];
      next[itemIndex] = {
        ...next[itemIndex],
        replacedStk: stkNumber,
        replacedWithStk: undefined,
        partBatchId: undefined,
        enteredZNumber: '',
      };
      return next;
    });
    setPendingOldStkSelection(null);
    showSuccess(
      `STK lama ${stkNumber} dipilih untuk ${matchedItem.partNumber} / Z${matchedItem.zNumber}`,
    );
    setStep('scan_new_stk');
  };

  const handleSelectPendingZNumber = (productPartId: number) => {
    if (!pendingOldStkSelection) {
      return;
    }

    const itemIndex = pendingOldStkSelection.itemIndices.find(
      index => partChangeItems[index].productPartId === productPartId,
    );
    if (itemIndex === undefined) {
      showError('Z Number yang dipilih tidak ditemukan');
      return;
    }

    selectPartForChange(itemIndex, pendingOldStkSelection.stkNumber);
  };

  const handleScanOldStk = async (value: string) => {
    const trimmed = extractStkNumber(value);
    if (!trimmed) {
      return;
    }
    if (!selectedLine || !selectedMachine) {
      showError('Scan Line dan Machine terlebih dahulu');
      return;
    }

    setIsLoading(true);
    try {
      const stkResponse = await fetchStkData(trimmed);
      if (!stkResponse.status || !stkResponse.data) {
        showError(stkResponse.message || `STK "${trimmed}" tidak ditemukan`);
        return;
      }

      const stkData: StkData = stkResponse.data;
      const matchingIndices = partChangeItems.reduce<number[]>(
        (indices, item, index) => {
          if (
            !item.replaced &&
            isSelectedStation(item.lineName, item.lineId, selectedLine) &&
            isSelectedStation(
              item.machineName,
              item.machineId,
              selectedMachine,
            ) &&
            isSamePart(item, stkData.part)
          ) {
            indices.push(index);
          }
          return indices;
        },
        [],
      );

      if (matchingIndices.length === 0) {
        const replacedMatch = partChangeItems.find(
          item =>
            isSelectedStation(item.lineName, item.lineId, selectedLine) &&
            isSelectedStation(
              item.machineName,
              item.machineId,
              selectedMachine,
            ) &&
            isSamePart(item, stkData.part),
        );
        if (replacedMatch?.replaced) {
          showError(
            `Semua posisi untuk part ${replacedMatch.partNumber} sudah diganti`,
          );
          return;
        }
        showError(
          `Part dari STK lama ${trimmed} tidak ditemukan pada Line ${
            selectedLine?.name || '-'
          } / Machine ${selectedMachine?.name || '-'}`,
        );
        return;
      }

      const finalStk = stkData.stkNumber || trimmed;
      if (matchingIndices.length > 1) {
        setPendingOldStkSelection({
          stkNumber: finalStk,
          itemIndices: matchingIndices,
        });
        return;
      }

      selectPartForChange(matchingIndices[0], finalStk);
    } catch (error) {
      showError(getErrorMessage(error, `Gagal mengambil data STK ${trimmed}`));
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanLine = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }

    const matchedItem = partChangeItems.find(item =>
      matchesStation(trimmed, item.lineName, item.lineId),
    );
    if (!matchedItem) {
      showError(`Line "${trimmed}" tidak ditemukan pada order ini`);
      return;
    }

    setSelectedLine({ id: matchedItem.lineId, name: matchedItem.lineName });
    setSelectedMachine(null);
    setPendingOldStkSelection(null);
    showSuccess(`Line ${matchedItem.lineName || '-'} cocok`);
    setStep('scan_machine');
  };

  const handleScanMachine = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || !selectedLine) {
      return;
    }

    const matchedItem = partChangeItems.find(
      item =>
        isSelectedStation(item.lineName, item.lineId, selectedLine) &&
        matchesStation(trimmed, item.machineName, item.machineId),
    );
    if (!matchedItem) {
      showError(
        `Machine "${trimmed}" tidak ditemukan pada Line ${
          selectedLine.name || '-'
        }`,
      );
      return;
    }

    setSelectedMachine({
      id: matchedItem.machineId,
      name: matchedItem.machineName,
    });
    showSuccess(`Machine ${matchedItem.machineName || '-'} cocok`);
    setStep('scan_old_stk');
  };

  const handleScanNewStk = async (value: string) => {
    const trimmed = extractStkNumber(value);
    if (!trimmed || !orderData) {
      return;
    }

    if (
      selectedItemIndex === null ||
      selectedItemIndex >= partChangeItems.length
    ) {
      showError('Scan STK lama terlebih dahulu');
      return;
    }

    const matchedItem = partChangeItems[selectedItemIndex];
    const isRegisteredInOrder = isStkListed(matchedItem.stkList, trimmed);
    if (!isRegisteredInOrder) {
      showError(`STK baru ${trimmed} tidak terdaftar untuk part ini`);
      return;
    }

    setIsLoading(true);
    try {
      const stkResponse = await fetchStkData(trimmed);
      if (!stkResponse.status || !stkResponse.data) {
        showError(stkResponse.message || `STK "${trimmed}" tidak ditemukan`);
        return;
      }

      const stkData: StkData = stkResponse.data;
      const finalStk = stkData.stkNumber || trimmed;
      if (
        normalizeValue(matchedItem.replacedStk || '') ===
        normalizeValue(finalStk)
      ) {
        showError('STK baru tidak boleh sama dengan STK lama');
        return;
      }

      const isAlreadyUsed = partChangeItems.some(
        item => item.replaced && item.partBatchId === stkData.id,
      );
      if (isAlreadyUsed) {
        showError(`STK ${finalStk} sudah digunakan untuk penggantian lain`);
        return;
      }

      setPartChangeItems(previous => {
        const next = [...previous];
        next[selectedItemIndex] = {
          ...next[selectedItemIndex],
          replacedWithStk: finalStk,
          partBatchId: stkData.id,
        };
        return next;
      });
      showSuccess(`STK baru ${finalStk} cocok. Masukkan Z Number.`);
      setStep('input_z_number');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mengambil data STK'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleZNumberChange = (value: string) => {
    if (selectedItemIndex === null) {
      return;
    }

    const sanitized = value.replace(/[^0-9]/g, '');
    setPartChangeItems(previous => {
      const next = [...previous];
      next[selectedItemIndex] = {
        ...next[selectedItemIndex],
        enteredZNumber: sanitized,
      };
      return next;
    });
  };

  const handleConfirmZNumber = () => {
    if (selectedItemIndex === null) {
      showError('Part yang akan diganti belum dipilih');
      return;
    }

    const item = partChangeItems[selectedItemIndex];
    if (!isValidZNumber(item.enteredZNumber || '', item.zNumber)) {
      showError('Z Number tidak sesuai');
      return;
    }

    setPartChangeItems(previous => {
      const next = [...previous];
      next[selectedItemIndex] = { ...next[selectedItemIndex], replaced: true };
      return next;
    });
    showSuccess(`Part ${item.partNumber} siap diganti`);
    setStep('part_confirmed');
  };

  const handleContinueChanging = () => {
    setSelectedItemIndex(null);
    setSelectedLine(null);
    setSelectedMachine(null);
    setPendingOldStkSelection(null);
    setStep('scan_line');
  };

  const handleCancelCurrentPart = () => {
    if (selectedItemIndex !== null) {
      setPartChangeItems(previous => {
        const next = [...previous];
        next[selectedItemIndex] = {
          ...next[selectedItemIndex],
          replacedStk: undefined,
          replacedWithStk: undefined,
          partBatchId: undefined,
          enteredZNumber: undefined,
        };
        return next;
      });
    }
    setSelectedItemIndex(null);
    setSelectedLine(null);
    setSelectedMachine(null);
    setPendingOldStkSelection(null);
    setStep('scan_line');
  };

  const handleFinish = async () => {
    if (selectedProductId == null) {
      showError('Product belum dipilih');
      return;
    }

    const invalidZNumberItem = partChangeItems.find(
      item =>
        item.replaced &&
        !isValidZNumber(item.enteredZNumber || '', item.zNumber),
    );
    if (invalidZNumberItem) {
      showError(`Z Number untuk ${invalidZNumberItem.partNumber} tidak sesuai`);
      return;
    }

    const items = partChangeItems.flatMap(item =>
      item.replaced && item.partBatchId != null
        ? [
            {
              partBatchId: item.partBatchId,
              productPartId: item.productPartId,
            },
          ]
        : [],
    );

    if (items.length === 0) {
      showError('Belum ada part yang diganti');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitSmt({
        lotNumber,
        productId: selectedProductId,
        items,
        productSelect,
      });
      showSuccess('Part Changing selesai!');
      setStep('finished');
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mengirim data Part Changing'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = useCallback(() => {
    setStep('scan_lot');
    setLotNumber('');
    setOrderData(null);
    setAvailableProducts([]);
    setSelectedProductId(null);
    setProductSelect('');
    setPartChangeItems([]);
    setSelectedItemIndex(null);
    setSelectedLine(null);
    setSelectedMachine(null);
    setSelectedItemForModal(null);
    setPendingOldStkSelection(null);
    setIsLoading(false);
    setIsSubmitting(false);
    scanBusyRef.current = false;
  }, []);

  const handleScan = (value: string) => {
    if (
      scanBusyRef.current ||
      isLoading ||
      isSubmitting ||
      pendingOldStkSelection
    ) {
      return;
    }

    scanBusyRef.current = true;
    let scanTask = Promise.resolve();

    switch (step) {
      case 'scan_lot':
        scanTask = handleScanLotNumber(value);
        break;
      case 'select_product': {
        const normalizedValue = value.trim().toLowerCase();
        const product = availableProducts.find(
          item =>
            String(item.id) === normalizedValue ||
            item.code.toLowerCase() === normalizedValue ||
            item.name.toLowerCase() === normalizedValue,
        );

        if (product) {
          scanTask = handleSelectProduct(product);
        } else if (availableProducts.length > 0) {
          showError(`Produk "${value}" tidak ditemukan dalam pilihan lot.`);
        }
        break;
      }
      case 'scan_product':
        handleScanProductSelect(value);
        break;
      case 'scan_old_stk':
        scanTask = handleScanOldStk(value);
        break;
      case 'scan_line':
        handleScanLine(value);
        break;
      case 'scan_machine':
        handleScanMachine(value);
        break;
      case 'scan_new_stk':
        scanTask = handleScanNewStk(value);
        break;
      default:
        break;
    }

    scanTask
      .finally(() => {
        scanBusyRef.current = false;
      })
      .catch(() => undefined);
  };

  useKeyenceScanner({ onScan: handleScan });

  const headerSubtitle =
    step === 'scan_lot'
      ? 'Scan Lot Number'
      : step === 'select_product'
      ? 'Pilih Product'
      : step === 'empty_details'
      ? 'Detail Tidak Tersedia'
      : step === 'scan_product'
      ? 'Scan Product Select'
      : step === 'scan_old_stk'
      ? 'Scan STK Lama'
      : step === 'scan_line'
      ? 'Scan Line'
      : step === 'scan_machine'
      ? `Scan Machine (${selectedLine?.name || '-'})`
      : step === 'scan_new_stk'
      ? 'Scan STK Pengganti'
      : step === 'input_z_number'
      ? 'Input Z Number'
      : step === 'part_confirmed'
      ? 'Part Tervalidasi'
      : 'Selesai';

  const replacedCount = partChangeItems.filter(item => item.replaced).length;

  return {
    step,
    lotNumber,
    isLoading,
    isSubmitting,
    availableProducts,
    orderData,
    productSelect,
    partChangeItems,
    selectedItemIndex,
    selectedLine,
    selectedMachine,
    selectedItemForModal,
    setSelectedItemForModal,
    pendingOldStkSelection,
    setPendingOldStkSelection,
    headerSubtitle,
    replacedCount,
    handleZNumberChange,
    handleConfirmZNumber,
    handleContinueChanging,
    handleCancelCurrentPart,
    handleSelectProduct,
    handleSelectPendingZNumber,
    handleFinish,
    handleReset,
  };
};

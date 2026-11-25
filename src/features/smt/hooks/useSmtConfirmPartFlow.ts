import { useCallback, useMemo, useRef, useState } from 'react';

import { useKeyenceScanner } from '../../../hooks/useKeyenceScanner';
import { showError, showSuccess } from '../../../services/toastService';
import { extractStkNumber } from '../../../utils/barcode';
import { getErrorMessage } from '../../../utils/errorMessage';
import { fetchStkData } from '../../warehouse/services/warehouseService';
import {
  fetchOrderByLotAndProduct,
  fetchOrderLotsByLotNumber,
  fetchSmtProductById,
} from '../services/smtService';
import type {
  OrderLotProduct,
  SmtOrderData,
  SmtProductDetail,
} from '../types';
import {
  getMachineProductParts,
  groupDetailsByMachine,
} from '../utils/confirmPart';
import { isSamePart } from '../utils/partChangingValidation';

export type SmtConfirmPartStep =
  | 'scan_lot'
  | 'select_product'
  | 'scan_product'
  | 'scan_line'
  | 'scan_machine'
  | 'scanning_parts'
  | 'finished';

export const useSmtConfirmPartFlow = () => {
  const scanBusyRef = useRef(false);
  const [step, setStep] = useState<SmtConfirmPartStep>('scan_lot');
  const [lotNumber, setLotNumber] = useState('');
  const [productSelect, setProductSelect] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [availableProducts, setAvailableProducts] = useState<OrderLotProduct[]>(
    [],
  );
  const [orderData, setOrderData] = useState<SmtOrderData | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [productData, setProductData] = useState<SmtProductDetail | null>(null);
  const [currentMachineIndex, setCurrentMachineIndex] = useState(0);
  const [scannedStkMap, setScannedStkMap] = useState<Map<number, string>>(
    new Map(),
  );

  const machineGroups = useMemo(
    () => groupDetailsByMachine(orderData?.details ?? []),
    [orderData],
  );
  const currentMachineGroup = machineGroups[currentMachineIndex] ?? null;
  const currentProductParts = useMemo(
    () =>
      getMachineProductParts(
        productData?.parts ?? [],
        currentMachineGroup?.line?.id,
        currentMachineGroup?.machine?.id,
      ),
    [currentMachineGroup, productData],
  );
  const relevantProductParts = useMemo(() => {
    if (!productData) return [];

    const partsById = new Map(
      machineGroups
        .flatMap(group =>
          getMachineProductParts(
            productData.parts,
            group.line?.id,
            group.machine?.id,
          ),
        )
        .map(part => [part.id, part]),
    );
    return Array.from(partsById.values());
  }, [machineGroups, productData]);
  const currentTarget =
    currentProductParts.find(part => !scannedStkMap.has(part.id)) ?? null;
  const totalParts = relevantProductParts.length;
  const totalScanned = scannedStkMap.size;

  const handleScanLotNumber = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    setLotNumber(trimmed);
    setIsLoading(true);
    try {
      const response = await fetchOrderLotsByLotNumber(trimmed);
      if (!response.status || response.data.length === 0) {
        showError(response.message || `Lot number ${trimmed} tidak ditemukan`);
        return;
      }

      setAvailableProducts(response.data);
      setStep('select_product');
      showSuccess(`Lot number ${trimmed} ditemukan`);
    } catch (error) {
      showError(getErrorMessage(error, `Lot number ${trimmed} tidak ditemukan`));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectProduct = async (product: OrderLotProduct) => {
    setIsLoading(true);
    try {
      const response = await fetchOrderByLotAndProduct(lotNumber, product.id);
      if (!response.status || !response.data) {
        showError(response.message || 'Detail order tidak ditemukan');
        return;
      }
      if (!response.data.details?.length) {
        showError('Detail mesin SMT tidak tersedia untuk product ini');
        return;
      }

      setOrderData(response.data);
      setSelectedProductId(product.id);
      setProductData(null);
      setScannedStkMap(new Map());
      setCurrentMachineIndex(0);
      setStep('scan_product');
      showSuccess(`Product ${product.name} dipilih`);
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mengambil detail order'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanProductSelect = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    setProductSelect(trimmed);
    setStep('scan_line');
    showSuccess(`Product Select ${trimmed} berhasil di-scan`);
  };

  const handleScanLine = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || !currentMachineGroup) return;

    const expected = currentMachineGroup.line;
    const matches =
      !expected ||
      expected.name.toLowerCase() === trimmed.toLowerCase() ||
      String(expected.id) === trimmed;

    if (!matches) {
      showError(`Line "${trimmed}" tidak cocok. Seharusnya ${expected?.name}`);
      return;
    }

    setStep('scan_machine');
    showSuccess(`Line ${expected?.name || '-'} sesuai`);
  };

  const handleScanMachine = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || !currentMachineGroup) return;

    const expected = currentMachineGroup.machine;
    const matches =
      !expected ||
      expected.name.toLowerCase() === trimmed.toLowerCase() ||
      String(expected.id) === trimmed;

    if (!matches) {
      showError(
        `Machine "${trimmed}" tidak cocok. Seharusnya ${expected?.name}`,
      );
      return;
    }

    if (selectedProductId == null) {
      showError('Product belum dipilih');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetchSmtProductById(selectedProductId);
      if (!response.status || !response.data) {
        showError(response.message || 'Detail part product tidak ditemukan');
        return;
      }

      const machineParts = getMachineProductParts(
        response.data.parts ?? [],
        currentMachineGroup.line?.id,
        currentMachineGroup.machine?.id,
      );
      if (machineParts.length === 0) {
        showError(
          `Part untuk Line ${currentMachineGroup.line?.name || '-'} dan Machine ${
            currentMachineGroup.machine?.name || '-'
          } tidak ditemukan`,
        );
        return;
      }

      setProductData(response.data);
      setStep('scanning_parts');
      showSuccess(
        `Machine ${expected?.name || '-'} sesuai. ${machineParts.length} part ditemukan`,
      );
    } catch (error) {
      showError(getErrorMessage(error, 'Gagal mengambil detail part product'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanStk = async (value: string) => {
    const stkNumber = extractStkNumber(value);
    if (!stkNumber || !currentMachineGroup || !currentTarget) return;

    if (
      Array.from(scannedStkMap.values()).some(
        scanned => scanned.toLowerCase() === stkNumber.toLowerCase(),
      )
    ) {
      showError(`STK ${stkNumber} sudah di-scan`);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetchStkData(stkNumber);
      if (!response.status || !response.data?.part) {
        showError(response.message || `STK ${stkNumber} tidak ditemukan`);
        return;
      }

      const actualPart = response.data.part;
      const expectedPart = currentTarget;
      if (
        !isSamePart(actualPart, {
          inventoryCode: expectedPart.code,
          partNumber: expectedPart.name,
        })
      ) {
        showError(
          `Urutan tidak sesuai. Z ${expectedPart.jetNumber} seharusnya ${
            expectedPart.name
          }, hasil scan ${actualPart.partNumber || '-'}`,
          'Part Tidak Sesuai',
        );
        return;
      }

      const nextScannedMap = new Map(scannedStkMap);
      nextScannedMap.set(
        currentTarget.id,
        response.data.stkNumber || stkNumber,
      );
      setScannedStkMap(nextScannedMap);
      showSuccess(
        `Z ${expectedPart.jetNumber} - ${expectedPart.name} sesuai`,
      );

      const groupComplete = currentProductParts.every(part =>
        nextScannedMap.has(part.id),
      );
      if (!groupComplete) return;

      const nextMachineIndex = currentMachineIndex + 1;
      if (nextMachineIndex >= machineGroups.length) {
        setStep('finished');
        showSuccess(
          'Semua part sesuai dengan urutan Z Number',
          'Confirm Part OK',
        );
        return;
      }

      const nextGroup = machineGroups[nextMachineIndex];
      const lineChanged =
        (currentMachineGroup.line?.id ?? currentMachineGroup.line?.name) !==
        (nextGroup.line?.id ?? nextGroup.line?.name);

      setCurrentMachineIndex(nextMachineIndex);
      setStep(lineChanged ? 'scan_line' : 'scan_machine');
      showSuccess(
        `Machine ${currentMachineGroup.machine?.name || '-'} selesai. Lanjut ke ${
          nextGroup.machine?.name || '-'
        }`,
      );
    } catch (error) {
      showError(getErrorMessage(error, `Gagal mengambil data STK ${stkNumber}`));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = useCallback(() => {
    setStep('scan_lot');
    setLotNumber('');
    setProductSelect('');
    setAvailableProducts([]);
    setOrderData(null);
    setSelectedProductId(null);
    setProductData(null);
    setCurrentMachineIndex(0);
    setScannedStkMap(new Map());
    setIsLoading(false);
    scanBusyRef.current = false;
  }, []);

  const handleScan = (value: string) => {
    if (scanBusyRef.current || isLoading) return;

    scanBusyRef.current = true;
    let task = Promise.resolve();

    switch (step) {
      case 'scan_lot':
        task = handleScanLotNumber(value);
        break;
      case 'select_product': {
        const normalizedValue = value.trim().toLowerCase();
        const product = availableProducts.find(
          item =>
            String(item.id) === normalizedValue ||
            item.code.toLowerCase() === normalizedValue ||
            item.name.toLowerCase() === normalizedValue,
        );
        if (product) task = handleSelectProduct(product);
        else showError(`Produk "${value}" tidak ditemukan dalam pilihan lot`);
        break;
      }
      case 'scan_product':
        handleScanProductSelect(value);
        break;
      case 'scan_line':
        handleScanLine(value);
        break;
      case 'scan_machine':
        task = handleScanMachine(value);
        break;
      case 'scanning_parts':
        task = handleScanStk(value);
        break;
      default:
        break;
    }

    task
      .finally(() => {
        scanBusyRef.current = false;
      })
      .catch(() => undefined);
  };

  useKeyenceScanner({ onScan: handleScan, enabled: step !== 'finished' });

  return {
    step,
    lotNumber,
    productSelect,
    isLoading,
    availableProducts,
    orderData,
    machineGroups,
    currentMachineIndex,
    currentMachineGroup,
    currentProductParts,
    currentTarget,
    scannedStkMap,
    totalParts,
    totalScanned,
    handleSelectProduct,
    handleReset,
  };
};

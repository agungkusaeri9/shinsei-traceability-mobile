import { extractStkNumber } from '../../../utils/barcode';

type PartIdentity = {
  inventoryCode: string;
  partNumber: string;
};

const normalizeValue = (value: string) => value.trim().toLowerCase();

export const isSamePart = (left: PartIdentity, right: PartIdentity) => {
  const inventoryCode = normalizeValue(right.inventoryCode);
  const partNumber = normalizeValue(right.partNumber);

  return (
    (Boolean(inventoryCode) &&
      normalizeValue(left.inventoryCode) === inventoryCode) ||
    (Boolean(partNumber) && normalizeValue(left.partNumber) === partNumber)
  );
};

export const isStkListed = (stkList: string[] | undefined, value: string) => {
  const normalizedValue = extractStkNumber(value).toLowerCase();
  return Boolean(
    normalizedValue &&
      stkList?.some(
        stk => extractStkNumber(stk).toLowerCase() === normalizedValue,
      ),
  );
};

export const isValidZNumber = (value: string, expected: number) => {
  const normalized = value.trim();
  return /^\d+$/.test(normalized) && Number(normalized) === expected;
};

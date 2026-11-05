import {
  isSamePart,
  isStkListed,
  isValidZNumber,
} from '../src/features/smt/utils/partChangingValidation';

describe('part changing validation', () => {
  it('matches an old STK part by inventory code or part number', () => {
    const orderPart = {
      inventoryCode: 'PDDM002026',
      partNumber: 'LTR18EZPJ680J',
    };

    expect(
      isSamePart(orderPart, {
        inventoryCode: 'pddm002026',
        partNumber: 'DIFFERENT',
      }),
    ).toBe(true);
    expect(
      isSamePart(orderPart, {
        inventoryCode: 'DIFFERENT',
        partNumber: 'ltr18ezpj680j',
      }),
    ).toBe(true);
    expect(
      isSamePart(orderPart, {
        inventoryCode: 'DIFFERENT',
        partNumber: 'DIFFERENT',
      }),
    ).toBe(false);
  });

  it('validates STK only from the order STK list', () => {
    const stkList = ['STK-001', 'STK-002;PDDM-001;100'];

    expect(isStkListed(stkList, 'stk-001')).toBe(true);
    expect(isStkListed(stkList, 'STK-002')).toBe(true);
    expect(isStkListed(stkList, 'STK-999')).toBe(false);
    expect(isStkListed(undefined, 'STK-001')).toBe(false);
  });

  it('validates Z Number numerically and rejects invalid input', () => {
    expect(isValidZNumber('0', 0)).toBe(true);
    expect(isValidZNumber('0012', 12)).toBe(true);
    expect(isValidZNumber('11', 12)).toBe(false);
    expect(isValidZNumber('', 0)).toBe(false);
    expect(isValidZNumber('12.0', 12)).toBe(false);
  });
});

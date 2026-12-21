import {
  getMachineProductParts,
  groupDetailsByMachine,
} from '../src/features/smt/utils/confirmPart';
import type { SmtOrderDetail, SmtProductPart } from '../src/features/smt/types';

const createDetail = (
  zNumber: number,
  machineId: number,
  partNumber: string,
): SmtOrderDetail => ({
  productPartId: zNumber,
  inventoryCode: `INV-${partNumber}`,
  partNumber,
  zNumber,
  stkList: [],
  line: { id: 1, name: 'L1', description: '', createdAt: '', updatedAt: '' },
  machine: {
    id: machineId,
    name: `M${machineId}`,
    description: '',
    createdAt: '',
    updatedAt: '',
  },
});

describe('confirmPart', () => {
  it('groups details by machine and sorts each group by Z Number', () => {
    const groups = groupDetailsByMachine([
      createDetail(20, 1, 'B'),
      createDetail(5, 2, 'C'),
      createDetail(10, 1, 'A'),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0].details.map(item => item.detail.zNumber)).toEqual([
      10, 20,
    ]);
    expect(groups[1].details[0].detail.partNumber).toBe('C');
  });

  it('filters product parts by line and machine then sorts by jetNumber', () => {
    const parts = [
      { id: 2, lineId: 1, machineId: 1, jetNumber: 20 },
      { id: 3, lineId: 1, machineId: 2, jetNumber: 5 },
      { id: 1, lineId: 1, machineId: 1, jetNumber: 10 },
    ] as SmtProductPart[];

    const result = getMachineProductParts(parts, 1, 1);

    expect(result.map(part => part.id)).toEqual([1, 2]);
  });
});

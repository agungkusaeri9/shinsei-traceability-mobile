import type {
  SmtLine,
  SmtMachine,
  SmtOrderDetail,
  SmtProductPart,
} from '../types';

export type ConfirmPartMachineGroup = {
  key: string;
  line: SmtLine | null;
  machine: SmtMachine | null;
  details: Array<{
    detail: SmtOrderDetail;
    originalIndex: number;
  }>;
};

export const groupDetailsByMachine = (
  details: SmtOrderDetail[],
): ConfirmPartMachineGroup[] => {
  const groups: ConfirmPartMachineGroup[] = [];
  const groupsByKey = new Map<string, ConfirmPartMachineGroup>();

  details.forEach((detail, originalIndex) => {
    const lineKey = detail.line?.id ?? detail.line?.name ?? 'no-line';
    const machineKey =
      detail.machine?.id ?? detail.machine?.name ?? `no-machine-${originalIndex}`;
    const key = `${lineKey}_${machineKey}`;
    let group = groupsByKey.get(key);

    if (!group) {
      group = {
        key,
        line: detail.line ?? null,
        machine: detail.machine ?? null,
        details: [],
      };
      groupsByKey.set(key, group);
      groups.push(group);
    }

    group.details.push({ detail, originalIndex });
  });

  groups.forEach(group => {
    group.details.sort(
      (left, right) =>
        left.detail.zNumber - right.detail.zNumber ||
        left.originalIndex - right.originalIndex,
    );
  });

  return groups;
};

export const getMachineProductParts = (
  parts: SmtProductPart[],
  lineId: number | undefined,
  machineId: number | undefined,
): SmtProductPart[] =>
  parts
    .filter(
      part =>
        (lineId == null || part.lineId === lineId) &&
        (machineId == null || part.machineId === machineId),
    )
    .sort(
      (left, right) =>
        left.jetNumber - right.jetNumber || left.id - right.id,
    );

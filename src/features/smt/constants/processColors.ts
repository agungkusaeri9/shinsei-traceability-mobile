import { colors } from '../../../theme';

const createProcessColor = (accent: string) => ({
  accent,
  badgeBackground: `${accent}25`,
  cardBackground: `${accent}20`,
  border: `${accent}30`,
});

export const smtProcessColors = {
  acceptance: createProcessColor(colors.purple),
  register: createProcessColor(colors.warning),
  changing: createProcessColor(colors.orange),
  confirmPart: createProcessColor(colors.indigo),
  finish: createProcessColor(colors.success),
} as const;

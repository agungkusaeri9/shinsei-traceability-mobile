export const APP_ROLES = {
  warehouse: 'WH',
  warehouseLeader: 'WH LDR',
  qa: 'QA',
  qaAssy: 'QA ASSY',
  smt: 'SMT',
  assy: 'ASSY',
  ppic: 'PPIC',
  delivery: 'DELIVERY',
  superadmin: 'SUPERADMIN',
  admin: 'ADMIN',
} as const;

export type RoleAccess = {
  dashboard: boolean;
  area: boolean;
  warehouse: boolean;
  smt: boolean;
  qaAssy: boolean;
  delivery: boolean;
};

const NO_AREA_ACCESS: RoleAccess = {
  dashboard: false,
  area: false,
  warehouse: false,
  smt: false,
  qaAssy: false,
  delivery: false,
};

export const normalizeRole = (role?: string | null): string =>
  role?.trim().replace(/\s+/g, ' ').toUpperCase() ?? '';

export const isSupportedRole = (role?: string | null): boolean =>
  Object.values(APP_ROLES).includes(
    normalizeRole(role) as (typeof APP_ROLES)[keyof typeof APP_ROLES],
  );

export const getRoleAccess = (role?: string | null): RoleAccess => {
  switch (normalizeRole(role)) {
    case APP_ROLES.superadmin:
    case APP_ROLES.ppic:
      return { ...NO_AREA_ACCESS, dashboard: true, area: true };
    case APP_ROLES.admin:
      return { ...NO_AREA_ACCESS, dashboard: true };
    case APP_ROLES.warehouse:
    case APP_ROLES.warehouseLeader:
      return { ...NO_AREA_ACCESS, dashboard: true, warehouse: true };
    case APP_ROLES.smt:
      return { ...NO_AREA_ACCESS, dashboard: true, smt: true };
    case APP_ROLES.qa:
    case APP_ROLES.qaAssy:
    case APP_ROLES.assy:
      return { ...NO_AREA_ACCESS, qaAssy: true };
    case APP_ROLES.delivery:
      return { ...NO_AREA_ACCESS, delivery: true };
    default:
      return NO_AREA_ACCESS;
  }
};

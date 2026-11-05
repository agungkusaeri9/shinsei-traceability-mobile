import {
  getRoleAccess,
  isSupportedRole,
  normalizeRole,
} from '../src/navigation/roleAccess';

describe('roleAccess', () => {
  it('normalizes role casing and whitespace', () => {
    expect(normalizeRole('  qa   assy ')).toBe('QA ASSY');
    expect(normalizeRole('Delivery')).toBe('DELIVERY');
  });

  it.each([
    ['WH', 'warehouse'],
    ['WH LDR', 'warehouse'],
    ['QA', 'qaAssy'],
    ['QA ASSY', 'qaAssy'],
    ['ASSY', 'qaAssy'],
    ['SMT', 'smt'],
    ['Delivery', 'delivery'],
  ] as const)('grants %s access only to %s area', (role, area) => {
    const access = getRoleAccess(role);

    expect(access[area]).toBe(true);
    expect(
      Object.entries(access)
        .filter(([key, enabled]) => enabled && key !== 'dashboard')
        .map(([key]) => key),
    ).toEqual([area]);
  });

  it('grants PPIC access to dashboard and area management', () => {
    expect(getRoleAccess('PPIC')).toEqual({
      dashboard: true,
      area: true,
      warehouse: false,
      smt: false,
      qaAssy: false,
      delivery: false,
    });
  });

  it('restores SUPERADMIN access to dashboard and area management', () => {
    expect(getRoleAccess('SUPERADMIN')).toEqual({
      dashboard: true,
      area: true,
      warehouse: false,
      smt: false,
      qaAssy: false,
      delivery: false,
    });
  });

  it('restores ADMIN dashboard access', () => {
    expect(getRoleAccess('ADMIN')).toEqual({
      dashboard: true,
      area: false,
      warehouse: false,
      smt: false,
      qaAssy: false,
      delivery: false,
    });
  });

  it.each(['unknown', '', undefined])(
    'does not grant unsupported role %s access to another area',
    role => {
      expect(Object.values(getRoleAccess(role)).some(Boolean)).toBe(false);
    },
  );

  it.each([
    'DELIVERY',
    'QA',
    'QA ASSY',
    'ASSY',
    'SMT',
    'PPIC',
    'WH',
    'WH LDR',
    'ADMIN',
    'SUPERADMIN',
  ])(
    'recognizes supported role %s',
    role => {
      expect(isSupportedRole(role)).toBe(true);
    },
  );

  it.each(['unknown', '', undefined])(
    'rejects unsupported role %s',
    role => {
      expect(isSupportedRole(role)).toBe(false);
    },
  );
});

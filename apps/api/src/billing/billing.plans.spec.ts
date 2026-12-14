import { describe, expect, it } from 'vitest';
import {
  PLAN_CATALOG,
  PLAN_ORDER,
  addInterval,
  addMonths,
  getMinimumPlanForFeature,
  getPlanLabel,
  getPlanPrice,
  hasPlanFeature,
  makePaymentReference,
} from './billing.constants.js';

describe('billing plan periods', () => {
  it('adds a month and clamps short months', () => {
    const start = new Date('2026-01-31T10:00:00.000Z');
    const next = addMonths(start, 1);
    expect(next.toISOString().slice(0, 10)).toBe('2026-02-28');
    expect(start.toISOString().slice(0, 10)).toBe('2026-01-31');
  });

  it('clamps leap day when adding a year', () => {
    const start = new Date('2024-02-29T10:00:00.000Z');
    const next = addInterval(start, 'YEARLY');
    expect(next.toISOString().slice(0, 10)).toBe('2025-02-28');
  });

  it('adds a calendar month', () => {
    const next = addInterval(new Date('2026-12-15T00:00:00.000Z'), 'MONTHLY');
    expect(next.toISOString().slice(0, 10)).toBe('2027-01-15');
  });
});

describe('three-tier plan catalog', () => {
  it('exposes Starter, Growth, and Scale in ascending order', () => {
    expect(PLAN_ORDER).toEqual(['FREE', 'PRO', 'ENTERPRISE']);
    expect(getPlanLabel('FREE')).toBe('Starter');
    expect(getPlanLabel('PRO')).toBe('Growth');
    expect(getPlanLabel('ENTERPRISE')).toBe('Scale');
  });

  it('uses minor units with 2 months free on yearly plans', () => {
    expect(PLAN_CATALOG.FREE.prices.USD.MONTHLY).toBe(0);
    expect(getPlanPrice('PRO', 'MONTHLY', 'USD')).toBe(2900);
    expect(getPlanPrice('PRO', 'YEARLY', 'USD')).toBe(29_000);
    expect(getPlanPrice('PRO', 'MONTHLY', 'VND')).toBe(690_000);
    expect(getPlanPrice('ENTERPRISE', 'MONTHLY', 'USD')).toBe(9900);
    expect(getPlanPrice('ENTERPRISE', 'YEARLY', 'USD')).toBe(99_000);
    expect(getPlanPrice('ENTERPRISE', 'MONTHLY', 'VND')).toBe(2_490_000);
  });

  it('gates Growth and Scale features monotonically across tiers', () => {
    expect(hasPlanFeature('FREE', 'campaigns')).toBe(false);
    expect(hasPlanFeature('PRO', 'campaigns')).toBe(true);
    expect(hasPlanFeature('ENTERPRISE', 'campaigns')).toBe(true);

    expect(hasPlanFeature('FREE', 'customRoles')).toBe(false);
    expect(hasPlanFeature('PRO', 'customRoles')).toBe(false);
    expect(hasPlanFeature('ENTERPRISE', 'customRoles')).toBe(true);

    expect(getMinimumPlanForFeature('dataExport')).toBe('PRO');
    expect(getMinimumPlanForFeature('auditLogs')).toBe('ENTERPRISE');
  });

  it('creates a readable, unique payment reference', () => {
    const first = makePaymentReference();
    const second = makePaymentReference();
    expect(first).toMatch(/^VL[0-9A-F]{10}$/);
    expect(first).not.toBe(second);
  });
});

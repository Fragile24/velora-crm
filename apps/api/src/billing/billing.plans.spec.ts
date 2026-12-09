import { describe, expect, it } from 'vitest';
import {
  addInterval,
  addMonths,
  getPlanPrice,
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

describe('billing prices', () => {
  it('uses minor units for each currency', () => {
    expect(getPlanPrice('PRO', 'MONTHLY', 'USD')).toBe(1200);
    expect(getPlanPrice('PRO', 'MONTHLY', 'VND')).toBe(299_000);
    expect(getPlanPrice('ENTERPRISE', 'YEARLY', 'USD')).toBe(39000);
  });

  it('creates a readable, unique payment reference', () => {
    const first = makePaymentReference();
    const second = makePaymentReference();
    expect(first).toMatch(/^VL[0-9A-F]{10}$/);
    expect(first).not.toBe(second);
  });
});

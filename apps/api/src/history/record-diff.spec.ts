import { buildHistoryChanges } from './record-diff.js';
import type { HistoryField } from './history.types.js';

interface SampleRecord {
  name: string;
  status: string | null;
  active: boolean;
  amount: unknown;
  dueAt: Date | null;
}

const FIELDS: readonly HistoryField<SampleRecord>[] = [
  { key: 'name', label: 'Name', get: (record) => record.name },
  { key: 'status', label: 'Status', get: (record) => record.status },
  { key: 'active', label: 'Active', get: (record) => record.active },
  { key: 'amount', label: 'Amount', get: (record) => record.amount },
  {
    key: 'dueAt',
    label: 'Due date',
    kind: 'date',
    get: (record) => record.dueAt,
  },
];

function makeRecord(overrides: Partial<SampleRecord> = {}): SampleRecord {
  return {
    name: 'Acme',
    status: 'NEW',
    active: false,
    amount: 1200,
    dueAt: null,
    ...overrides,
  };
}

describe('buildHistoryChanges', () => {
  it('reports only fields whose display value changed', () => {
    const changes = buildHistoryChanges(
      makeRecord(),
      makeRecord({
        name: 'Acme Holdings',
        status: 'CONTACTED',
        active: true,
        amount: 1800,
      }),
      FIELDS,
    );

    expect(changes).toEqual([
      { field: 'name', label: 'Name', kind: 'text', from: 'Acme', to: 'Acme Holdings' },
      {
        field: 'status',
        label: 'Status',
        kind: 'text',
        from: 'NEW',
        to: 'CONTACTED',
      },
      {
        field: 'active',
        label: 'Active',
        kind: 'text',
        from: 'No',
        to: 'Yes',
      },
      {
        field: 'amount',
        label: 'Amount',
        kind: 'text',
        from: '1,200',
        to: '1,800',
      },
    ]);
  });

  it('returns no changes when nothing changed', () => {
    expect(buildHistoryChanges(makeRecord(), makeRecord(), FIELDS)).toEqual([]);
  });

  it('handles cleared and added values and serializes dates', () => {
    const dueAt = new Date('2026-12-20T00:00:00.000Z');
    const changes = buildHistoryChanges(
      makeRecord({ status: null, dueAt: null }),
      makeRecord({ status: 'QUALIFIED', dueAt }),
      FIELDS,
    );

    expect(changes).toEqual([
      {
        field: 'status',
        label: 'Status',
        kind: 'text',
        from: null,
        to: 'QUALIFIED',
      },
      {
        field: 'dueAt',
        label: 'Due date',
        kind: 'date',
        from: null,
        to: dueAt.toISOString(),
      },
    ]);
  });

  it('formats decimal-like values with grouping', () => {
    const decimal = { toNumber: () => 18500000 };
    const changes = buildHistoryChanges(
      makeRecord({ amount: null }),
      makeRecord({ amount: decimal }),
      FIELDS,
    );

    expect(changes).toContainEqual({
      field: 'amount',
      label: 'Amount',
      kind: 'text',
      from: null,
      to: '18,500,000',
    });
  });
});

import type {
  HistoryChange,
  HistoryField,
} from './history.types.js';

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatHistoryValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.trim() ? value : null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? formatNumber(value) : String(value);
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'object') {
    const decimalLike = value as {
      toNumber?: () => number;
      toString?: () => string;
    };
    if (typeof decimalLike.toNumber === 'function') {
      return formatNumber(decimalLike.toNumber());
    }
    if (
      typeof decimalLike.toString === 'function' &&
      decimalLike.toString !== Object.prototype.toString
    ) {
      return decimalLike.toString();
    }
    return JSON.stringify(value);
  }
  if (typeof value === 'symbol') return value.toString();
  return null;
}

export function buildHistoryChanges<T>(
  before: T,
  after: T,
  fields: readonly HistoryField<T>[],
): HistoryChange[] {
  const changes: HistoryChange[] = [];

  for (const field of fields) {
    if (field.compare && field.compare(before) === field.compare(after)) {
      continue;
    }
    const from = formatHistoryValue(field.get(before));
    const to = formatHistoryValue(field.get(after));
    if (from === to && !field.compare) continue;

    changes.push({
      field: field.key,
      label: field.label,
      kind: field.kind ?? 'text',
      from,
      to,
    });
  }

  return changes;
}

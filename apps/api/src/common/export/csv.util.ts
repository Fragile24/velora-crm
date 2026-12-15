export interface CsvColumn<T> {
  key: string;
  label: string;
  getValue: (row: T) => string | number | boolean | null | undefined;
}

const FORMULA_PREFIX = /^(?:[\t\r\n]|\s*[=+\-@])/;

function escapeCsvCell(
  raw: string | number | boolean | null | undefined,
): string {
  if (raw === null || raw === undefined) {
    return '';
  }

  let value = String(raw);
  if (FORMULA_PREFIX.test(value)) {
    value = `'${value}`;
  }

  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

export function buildCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const header = columns.map((col) => escapeCsvCell(col.label)).join(',');
  const body = rows.map((row) =>
    columns.map((col) => escapeCsvCell(col.getValue(row))).join(','),
  );
  return [header, ...body].join('\r\n');
}

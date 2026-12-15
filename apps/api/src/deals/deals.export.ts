import { BadRequestException } from '@nestjs/common';
import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import {
  DEAL_EXPORT_COLUMN_KEYS,
  type DealExportColumnKey,
} from './deals.constants.js';
import type { DealResponseDto } from './dto/deal-response.dto.js';

const DEAL_EXPORT_COLUMN_MAP: Record<
  DealExportColumnKey,
  CsvColumn<DealResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (d) => d.id },
  ownerName: {
    key: 'ownerName',
    label: 'Deal Owner',
    getValue: (d) => d.owner?.name ?? '',
  },
  title: { key: 'title', label: 'Deal Title', getValue: (d) => d.title },
  accountName: {
    key: 'accountName',
    label: 'Account',
    getValue: (d) => d.accountName,
  },
  contactName: {
    key: 'contactName',
    label: 'Contact',
    getValue: (d) => d.contactName,
  },
  stage: { key: 'stage', label: 'Stage', getValue: (d) => d.stage },
  value: {
    key: 'value',
    label: 'Value',
    getValue: (d) => d.value,
  },
  currency: { key: 'currency', label: 'Currency', getValue: (d) => d.currency },
  expectedCloseAt: {
    key: 'expectedCloseAt',
    label: 'Expected Close Date',
    getValue: (d) =>
      d.expectedCloseAt ? d.expectedCloseAt.toISOString().slice(0, 10) : '',
  },
  description: {
    key: 'description',
    label: 'Description',
    getValue: (d) => d.description,
  },
  createdAt: {
    key: 'createdAt',
    label: 'Created At',
    getValue: (d) => d.createdAt.toISOString(),
  },
  updatedAt: {
    key: 'updatedAt',
    label: 'Updated At',
    getValue: (d) => d.updatedAt.toISOString(),
  },
};

export function resolveExportColumns(
  requested?: DealExportColumnKey[],
): CsvColumn<DealResponseDto>[] {
  if (requested !== undefined && !Array.isArray(requested)) {
    throw new BadRequestException('columns must be an array');
  }
  const uniqueRequested = [...new Set(requested ?? [])];
  const validKeys = uniqueRequested.filter(
    (key): key is DealExportColumnKey => DEAL_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys =
    validKeys.length > 0 ? validKeys : [...DEAL_EXPORT_COLUMN_KEYS];
  return keys.map((key) => DEAL_EXPORT_COLUMN_MAP[key]);
}

export function serializeDealsExport(
  deals: DealResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: DealExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const projected = deals.map((deal) =>
      Object.fromEntries(columns.map((col) => [col.key, col.getValue(deal)])),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-deals-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(deals, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-deals-${dateStamp}.csv`,
  };
}

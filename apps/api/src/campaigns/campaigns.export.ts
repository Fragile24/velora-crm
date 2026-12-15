import { BadRequestException } from '@nestjs/common';
import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import {
  CAMPAIGN_EXPORT_COLUMN_KEYS,
  type CampaignExportColumnKey,
} from './campaigns.constants.js';
import type { CampaignResponseDto } from './dto/campaign-response.dto.js';

const CAMPAIGN_EXPORT_COLUMN_MAP: Record<
  CampaignExportColumnKey,
  CsvColumn<CampaignResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (c) => c.id },
  ownerName: {
    key: 'ownerName',
    label: 'Campaign Owner',
    getValue: (c) => c.owner?.name ?? '',
  },
  name: { key: 'name', label: 'Campaign Name', getValue: (c) => c.name },
  type: { key: 'type', label: 'Type', getValue: (c) => c.type },
  status: { key: 'status', label: 'Status', getValue: (c) => c.status },
  startDate: {
    key: 'startDate',
    label: 'Start Date',
    getValue: (c) => (c.startDate ? c.startDate.toISOString().slice(0, 10) : ''),
  },
  endDate: {
    key: 'endDate',
    label: 'End Date',
    getValue: (c) => (c.endDate ? c.endDate.toISOString().slice(0, 10) : ''),
  },
  budget: { key: 'budget', label: 'Budget', getValue: (c) => c.budget },
  expectedRevenue: {
    key: 'expectedRevenue',
    label: 'Expected Revenue',
    getValue: (c) => c.expectedRevenue,
  },
  description: {
    key: 'description',
    label: 'Description',
    getValue: (c) => c.description,
  },
  createdAt: {
    key: 'createdAt',
    label: 'Created At',
    getValue: (c) => c.createdAt.toISOString(),
  },
  updatedAt: {
    key: 'updatedAt',
    label: 'Updated At',
    getValue: (c) => c.updatedAt.toISOString(),
  },
};

export function resolveExportColumns(
  requested?: CampaignExportColumnKey[],
): CsvColumn<CampaignResponseDto>[] {
  if (requested !== undefined && !Array.isArray(requested)) {
    throw new BadRequestException('columns must be an array');
  }
  const uniqueRequested = [...new Set(requested ?? [])];
  const validKeys = uniqueRequested.filter(
    (key): key is CampaignExportColumnKey =>
      CAMPAIGN_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys =
    validKeys.length > 0 ? validKeys : [...CAMPAIGN_EXPORT_COLUMN_KEYS];
  return keys.map((key) => CAMPAIGN_EXPORT_COLUMN_MAP[key]);
}

export function serializeCampaignsExport(
  campaigns: CampaignResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: CampaignExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const projected = campaigns.map((campaign) =>
      Object.fromEntries(
        columns.map((col) => [col.key, col.getValue(campaign)]),
      ),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-campaigns-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(campaigns, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-campaigns-${dateStamp}.csv`,
  };
}

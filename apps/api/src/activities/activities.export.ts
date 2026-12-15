import { BadRequestException } from '@nestjs/common';
import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import {
  ACTIVITY_EXPORT_COLUMN_KEYS,
  ACTIVITY_MODULE_CONFIG,
  type ActivityExportColumnKey,
  type ActivityModuleType,
} from './activities.constants.js';
import type { ActivityResponseDto } from './dto/activity-response.dto.js';

const ACTIVITY_EXPORT_COLUMN_MAP: Record<
  ActivityExportColumnKey,
  CsvColumn<ActivityResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (a) => a.id },
  ownerName: {
    key: 'ownerName',
    label: 'Assigned To',
    getValue: (a) => a.owner?.name ?? '',
  },
  subject: { key: 'subject', label: 'Subject', getValue: (a) => a.subject },
  type: { key: 'type', label: 'Type', getValue: (a) => a.type },
  status: { key: 'status', label: 'Status', getValue: (a) => a.status },
  priority: { key: 'priority', label: 'Priority', getValue: (a) => a.priority },
  accountName: {
    key: 'accountName',
    label: 'Account',
    getValue: (a) => a.accountName,
  },
  contactName: {
    key: 'contactName',
    label: 'Contact',
    getValue: (a) => a.contactName,
  },
  dealTitle: {
    key: 'dealTitle',
    label: 'Deal',
    getValue: (a) => a.dealTitle,
  },
  dueAt: {
    key: 'dueAt',
    label: 'Due Date',
    getValue: (a) => (a.dueAt ? a.dueAt.toISOString() : ''),
  },
  startAt: {
    key: 'startAt',
    label: 'Start',
    getValue: (a) => (a.startAt ? a.startAt.toISOString() : ''),
  },
  endAt: {
    key: 'endAt',
    label: 'End',
    getValue: (a) => (a.endAt ? a.endAt.toISOString() : ''),
  },
  durationMinutes: {
    key: 'durationMinutes',
    label: 'Duration (minutes)',
    getValue: (a) => a.durationMinutes,
  },
  callDirection: {
    key: 'callDirection',
    label: 'Call Direction',
    getValue: (a) => a.callDirection,
  },
  callResult: {
    key: 'callResult',
    label: 'Call Result',
    getValue: (a) => a.callResult,
  },
  location: {
    key: 'location',
    label: 'Location',
    getValue: (a) => a.location,
  },
  description: {
    key: 'description',
    label: 'Description',
    getValue: (a) => a.body,
  },
  createdAt: {
    key: 'createdAt',
    label: 'Created At',
    getValue: (a) => a.createdAt.toISOString(),
  },
  updatedAt: {
    key: 'updatedAt',
    label: 'Updated At',
    getValue: (a) => a.updatedAt.toISOString(),
  },
};

export function resolveExportColumns(
  requested?: ActivityExportColumnKey[],
): CsvColumn<ActivityResponseDto>[] {
  if (requested !== undefined && !Array.isArray(requested)) {
    throw new BadRequestException('columns must be an array');
  }
  const uniqueRequested = [...new Set(requested ?? [])];
  const validKeys = uniqueRequested.filter(
    (key): key is ActivityExportColumnKey =>
      ACTIVITY_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys =
    validKeys.length > 0 ? validKeys : [...ACTIVITY_EXPORT_COLUMN_KEYS];
  return keys.map((key) => ACTIVITY_EXPORT_COLUMN_MAP[key]);
}

export function serializeActivitiesExport(
  moduleType: ActivityModuleType,
  activities: ActivityResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: ActivityExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const slug = ACTIVITY_MODULE_CONFIG[moduleType].fileSlug;

  if (format === 'json') {
    const projected = activities.map((activity) =>
      Object.fromEntries(
        columns.map((col) => [col.key, col.getValue(activity)]),
      ),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-${slug}-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(activities, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-${slug}-${dateStamp}.csv`,
  };
}

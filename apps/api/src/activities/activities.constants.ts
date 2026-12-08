import {
  ActivityPriority,
  ActivityStatus,
  CallDirection,
} from '../generated/prisma/client.js';

export type ActivityModuleType = 'TASK' | 'MEETING' | 'CALL';

export const ACTIVITY_STATUSES = Object.values(ActivityStatus);
export const ACTIVITY_PRIORITIES = Object.values(ActivityPriority);
export const CALL_DIRECTIONS = Object.values(CallDirection);

export const ACTIVITY_MODULE_CONFIG: Record<
  ActivityModuleType,
  { singular: string; plural: string; fileSlug: string }
> = {
  TASK: { singular: 'Task', plural: 'Tasks', fileSlug: 'tasks' },
  MEETING: { singular: 'Meeting', plural: 'Meetings', fileSlug: 'meetings' },
  CALL: { singular: 'Call', plural: 'Calls', fileSlug: 'calls' },
};

export const ACTIVITY_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'subject',
  'priority',
  'status',
  'dueAt',
  'startAt',
  'endAt',
  'durationMinutes',
] as const;

export type ActivitySortField = (typeof ACTIVITY_SORT_FIELDS)[number];

export const ACTIVITY_MASS_UPDATABLE_FIELDS = [
  'status',
  'priority',
  'ownerId',
  'dueAt',
  'startAt',
  'location',
  'callResult',
] as const;

export type ActivityMassUpdatableField =
  (typeof ACTIVITY_MASS_UPDATABLE_FIELDS)[number];

export const ACTIVITY_EXPORT_COLUMN_KEYS = [
  'id',
  'ownerName',
  'subject',
  'type',
  'status',
  'priority',
  'accountName',
  'contactName',
  'dealTitle',
  'dueAt',
  'startAt',
  'endAt',
  'durationMinutes',
  'callDirection',
  'callResult',
  'location',
  'description',
  'createdAt',
  'updatedAt',
] as const;

export type ActivityExportColumnKey =
  (typeof ACTIVITY_EXPORT_COLUMN_KEYS)[number];

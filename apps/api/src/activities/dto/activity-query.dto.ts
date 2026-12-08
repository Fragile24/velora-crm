import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type {
  ActivityPriority,
  ActivityStatus,
} from '../../generated/prisma/client.js';
import {
  ACTIVITY_PRIORITIES,
  ACTIVITY_SORT_FIELDS,
  ACTIVITY_STATUSES,
  type ActivityModuleType,
  type ActivitySortField,
} from '../activities.constants.js';

export interface ActivityFilterParams {
  search?: string;
  status?: ActivityStatus[];
  priority?: ActivityPriority[];
  ownerId?: string;
  accountId?: string;
  contactId?: string;
  dealId?: string;
  dueFrom?: Date;
  dueTo?: Date;
  startFrom?: Date;
  startTo?: Date;
}

export interface ActivityListQuery extends ActivityFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: ActivitySortField;
  sortOrder: SortOrder;
}

function splitCsvValues(value?: string | string[]): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseOptionalDate(
  value?: string,
  endOfDay = false,
): Date | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  if (endOfDay) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}

export function parseActivityFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): ActivityFilterParams {
  const statusValues = splitCsvValues(
    raw.status as string | string[] | undefined,
  ).filter((item): item is ActivityStatus =>
    ACTIVITY_STATUSES.includes(item as ActivityStatus),
  );
  const priorityValues = splitCsvValues(
    raw.priority as string | string[] | undefined,
  ).filter((item): item is ActivityPriority =>
    ACTIVITY_PRIORITIES.includes(item as ActivityPriority),
  );

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    status: statusValues.length > 0 ? statusValues : undefined,
    priority: priorityValues.length > 0 ? priorityValues : undefined,
    ownerId: trimString(raw.ownerId),
    accountId: trimString(raw.accountId),
    contactId: trimString(raw.contactId),
    dealId: trimString(raw.dealId),
    dueFrom: parseOptionalDate(
      typeof raw.dueFrom === 'string' ? raw.dueFrom : undefined,
    ),
    dueTo: parseOptionalDate(
      typeof raw.dueTo === 'string' ? raw.dueTo : undefined,
      true,
    ),
    startFrom: parseOptionalDate(
      typeof raw.startFrom === 'string' ? raw.startFrom : undefined,
    ),
    startTo: parseOptionalDate(
      typeof raw.startTo === 'string' ? raw.startTo : undefined,
      true,
    ),
  };
}

export function parseActivityListQuery(
  raw: Record<string, string | string[] | undefined>,
): ActivityListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: ActivitySortField = ACTIVITY_SORT_FIELDS.includes(
    candidateSort as ActivitySortField,
  )
    ? (candidateSort as ActivitySortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseActivityFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

export type { ActivityModuleType };

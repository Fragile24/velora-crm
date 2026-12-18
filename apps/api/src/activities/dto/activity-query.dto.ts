import { BadRequestException } from '@nestjs/common';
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

const ALLOWED_ACTIVITY_FILTER_KEYS = new Set([
  'search',
  'status',
  'priority',
  'ownerId',
  'accountId',
  'contactId',
  'dealId',
  'dueFrom',
  'dueTo',
  'startFrom',
  'startTo',
]);

function splitCsvValues(value?: string | string[]): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .filter((entry): entry is string => typeof entry === 'string')
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseEnumFilter<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fieldName: string,
  strict: boolean,
): T[] {
  if (strict && raw !== undefined) {
    if (typeof raw !== 'string' && !Array.isArray(raw)) {
      throw new BadRequestException(`Invalid ${fieldName} filter`);
    }
    if (Array.isArray(raw) && raw.some((entry) => typeof entry !== 'string')) {
      throw new BadRequestException(`Invalid ${fieldName} filter`);
    }
  }
  const tokens = splitCsvValues(raw as string | string[] | undefined);
  const valid: T[] = [];
  for (const token of tokens) {
    if (allowed.includes(token as T)) {
      valid.push(token as T);
    } else if (strict) {
      throw new BadRequestException(`Invalid ${fieldName} filter value: ${token}`);
    }
  }
  return valid;
}

function parseOptionalDate(
  value: unknown,
  endOfDay: boolean,
  fieldName: string,
  strict: boolean,
): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !value.trim()) {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a valid date`);
    }
    return undefined;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a valid date`);
    }
    return undefined;
  }
  if (endOfDay) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}

function parseOptionalString(
  value: unknown,
  fieldName: string,
  strict: boolean,
): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a string`);
    }
    return undefined;
  }
  return value.trim() || undefined;
}

export function parseActivityFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): ActivityFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_ACTIVITY_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
  }

  const statusValues = parseEnumFilter(raw.status, ACTIVITY_STATUSES, 'status', strict);
  const priorityValues = parseEnumFilter(raw.priority, ACTIVITY_PRIORITIES, 'priority', strict);

  return {
    search: parseOptionalString(raw.search, 'search', strict),
    status: statusValues.length > 0 ? statusValues : undefined,
    priority: priorityValues.length > 0 ? priorityValues : undefined,
    ownerId: parseOptionalString(raw.ownerId, 'ownerId', strict),
    accountId: parseOptionalString(raw.accountId, 'accountId', strict),
    contactId: parseOptionalString(raw.contactId, 'contactId', strict),
    dealId: parseOptionalString(raw.dealId, 'dealId', strict),
    dueFrom: parseOptionalDate(raw.dueFrom, false, 'dueFrom', strict),
    dueTo: parseOptionalDate(raw.dueTo, true, 'dueTo', strict),
    startFrom: parseOptionalDate(raw.startFrom, false, 'startFrom', strict),
    startTo: parseOptionalDate(raw.startTo, true, 'startTo', strict),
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

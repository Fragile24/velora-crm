import { BadRequestException } from '@nestjs/common';
import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type { ContactStatus } from '../../generated/prisma/client.js';
import {
  CONTACT_SORT_FIELDS,
  CONTACT_STATUSES,
  type ContactSortField,
} from '../contacts.constants.js';

export interface ContactFilterParams {
  search?: string;
  status?: ContactStatus[];
  ownerId?: string;
  department?: string;
  country?: string;
  city?: string;
  emailOptOut?: boolean;
}

export interface ContactListQuery extends ContactFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: ContactSortField;
  sortOrder: SortOrder;
}

const ALLOWED_CONTACT_FILTER_KEYS = new Set([
  'search',
  'status',
  'ownerId',
  'department',
  'country',
  'city',
  'emailOptOut',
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

function parseOptionalBoolean(
  value: unknown,
  fieldName: string,
  strict: boolean,
): boolean | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (strict) {
    throw new BadRequestException(`${fieldName} filter must be a boolean`);
  }
  return undefined;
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

export function parseContactFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): ContactFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_CONTACT_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
    if (raw.status !== undefined) {
      if (typeof raw.status !== 'string' && !Array.isArray(raw.status)) {
        throw new BadRequestException('Invalid status filter');
      }
      if (
        Array.isArray(raw.status) &&
        raw.status.some((entry) => typeof entry !== 'string')
      ) {
        throw new BadRequestException('Invalid status filter');
      }
    }
  }

  const tokens = splitCsvValues(raw.status as string | string[] | undefined);
  const statusValues: ContactStatus[] = [];
  for (const token of tokens) {
    if (CONTACT_STATUSES.includes(token as ContactStatus)) {
      statusValues.push(token as ContactStatus);
    } else if (strict) {
      throw new BadRequestException(`Invalid status filter value: ${token}`);
    }
  }

  return {
    search: parseOptionalString(raw.search, 'search', strict),
    status: statusValues.length > 0 ? statusValues : undefined,
    ownerId: parseOptionalString(raw.ownerId, 'ownerId', strict),
    department: parseOptionalString(raw.department, 'department', strict),
    country: parseOptionalString(raw.country, 'country', strict),
    city: parseOptionalString(raw.city, 'city', strict),
    emailOptOut: parseOptionalBoolean(raw.emailOptOut, 'emailOptOut', strict),
  };
}

export function parseContactListQuery(
  raw: Record<string, string | string[] | undefined>,
): ContactListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: ContactSortField = CONTACT_SORT_FIELDS.includes(
    candidateSort as ContactSortField,
  )
    ? (candidateSort as ContactSortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseContactFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

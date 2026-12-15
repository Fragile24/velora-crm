import { BadRequestException } from '@nestjs/common';
import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type { AccountType } from '../../generated/prisma/client.js';
import {
  ACCOUNT_SORT_FIELDS,
  ACCOUNT_TYPES,
  type AccountSortField,
} from '../accounts.constants.js';

export interface AccountFilterParams {
  search?: string;
  type?: AccountType[];
  ownerId?: string;
  industry?: string;
  country?: string;
  city?: string;
  minRevenue?: number;
  maxRevenue?: number;
}

export interface AccountListQuery extends AccountFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: AccountSortField;
  sortOrder: SortOrder;
}

const ALLOWED_ACCOUNT_FILTER_KEYS = new Set([
  'search',
  'type',
  'ownerId',
  'industry',
  'country',
  'city',
  'minRevenue',
  'maxRevenue',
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

function parseOptionalNumber(
  value: unknown,
  fieldName: string,
  strict: boolean,
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || (strict && parsed < 0)) {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a non-negative number`);
    }
    return undefined;
  }
  return parsed;
}

export function parseAccountFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): AccountFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_ACCOUNT_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
    if (
      raw.type !== undefined &&
      typeof raw.type !== 'string' &&
      !Array.isArray(raw.type)
    ) {
      throw new BadRequestException('Invalid type filter');
    }
  }

  const tokens = splitCsvValues(raw.type as string | string[] | undefined);
  const typeValues: AccountType[] = [];
  for (const token of tokens) {
    if (ACCOUNT_TYPES.includes(token as AccountType)) {
      typeValues.push(token as AccountType);
    } else if (strict) {
      throw new BadRequestException(`Invalid type filter value: ${token}`);
    }
  }

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    type: typeValues.length > 0 ? typeValues : undefined,
    ownerId: trimString(raw.ownerId),
    industry: trimString(raw.industry),
    country: trimString(raw.country),
    city: trimString(raw.city),
    minRevenue: parseOptionalNumber(raw.minRevenue, 'minRevenue', strict),
    maxRevenue: parseOptionalNumber(raw.maxRevenue, 'maxRevenue', strict),
  };
}

export function parseAccountListQuery(
  raw: Record<string, string | string[] | undefined>,
): AccountListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: AccountSortField = ACCOUNT_SORT_FIELDS.includes(
    candidateSort as AccountSortField,
  )
    ? (candidateSort as AccountSortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseAccountFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

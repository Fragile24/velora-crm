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

function splitCsvValues(value?: string | string[]): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseOptionalNumber(value?: string | number): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseAccountFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): AccountFilterParams {
  const typeValues = splitCsvValues(
    raw.type as string | string[] | undefined,
  ).filter((item): item is AccountType =>
    ACCOUNT_TYPES.includes(item as AccountType),
  );

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    type: typeValues.length > 0 ? typeValues : undefined,
    ownerId: trimString(raw.ownerId),
    industry: trimString(raw.industry),
    country: trimString(raw.country),
    city: trimString(raw.city),
    minRevenue: parseOptionalNumber(
      raw.minRevenue as string | number | undefined,
    ),
    maxRevenue: parseOptionalNumber(
      raw.maxRevenue as string | number | undefined,
    ),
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

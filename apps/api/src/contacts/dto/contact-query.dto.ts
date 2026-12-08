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

function splitCsvValues(value?: string | string[]): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseOptionalBoolean(value?: string | boolean): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

export function parseContactFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): ContactFilterParams {
  const statusValues = splitCsvValues(
    raw.status as string | string[] | undefined,
  ).filter((item): item is ContactStatus =>
    CONTACT_STATUSES.includes(item as ContactStatus),
  );

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    status: statusValues.length > 0 ? statusValues : undefined,
    ownerId: trimString(raw.ownerId),
    department: trimString(raw.department),
    country: trimString(raw.country),
    city: trimString(raw.city),
    emailOptOut: parseOptionalBoolean(
      raw.emailOptOut as string | boolean | undefined,
    ),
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

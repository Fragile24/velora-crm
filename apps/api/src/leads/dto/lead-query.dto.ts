import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type {
  LeadRating,
  LeadSource,
  LeadStatus,
} from '../../generated/prisma/client.js';
import {
  LEAD_RATINGS,
  LEAD_SORT_FIELDS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSortField,
} from '../leads.constants.js';

export interface LeadFilterParams {
  search?: string;
  leadStatus?: LeadStatus[];
  leadSource?: LeadSource[];
  rating?: LeadRating[];
  industry?: string;
  ownerId?: string;
  country?: string;
  city?: string;
  emailOptOut?: boolean;
  minRevenue?: number;
  maxRevenue?: number;
}

export interface LeadListQuery extends LeadFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: LeadSortField;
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

function parseOptionalNumber(value?: string | number): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseLeadFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): LeadFilterParams {
  const statusValues = splitCsvValues(
    raw.leadStatus as string | string[] | undefined,
  ).filter((item): item is LeadStatus =>
    LEAD_STATUSES.includes(item as LeadStatus),
  );

  const sourceValues = splitCsvValues(
    raw.leadSource as string | string[] | undefined,
  ).filter((item): item is LeadSource =>
    LEAD_SOURCES.includes(item as LeadSource),
  );

  const ratingValues = splitCsvValues(
    raw.rating as string | string[] | undefined,
  ).filter((item): item is LeadRating =>
    LEAD_RATINGS.includes(item as LeadRating),
  );

  const trimString = (v: unknown) =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined;

  return {
    search: trimString(raw.search),
    leadStatus: statusValues.length > 0 ? statusValues : undefined,
    leadSource: sourceValues.length > 0 ? sourceValues : undefined,
    rating: ratingValues.length > 0 ? ratingValues : undefined,
    industry: trimString(raw.industry),
    ownerId: trimString(raw.ownerId),
    country: trimString(raw.country),
    city: trimString(raw.city),
    emailOptOut: parseOptionalBoolean(
      raw.emailOptOut as string | boolean | undefined,
    ),
    minRevenue: parseOptionalNumber(
      raw.minRevenue as string | number | undefined,
    ),
    maxRevenue: parseOptionalNumber(
      raw.maxRevenue as string | number | undefined,
    ),
  };
}

export function parseLeadListQuery(
  raw: Record<string, string | string[] | undefined>,
): LeadListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: LeadSortField = LEAD_SORT_FIELDS.includes(
    candidateSort as LeadSortField,
  )
    ? (candidateSort as LeadSortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseLeadFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

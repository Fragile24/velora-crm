import { BadRequestException } from '@nestjs/common';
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

const ALLOWED_LEAD_FILTER_KEYS = new Set([
  'search',
  'leadStatus',
  'leadSource',
  'rating',
  'industry',
  'ownerId',
  'country',
  'city',
  'emailOptOut',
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

function parseOptionalNumber(
  value: unknown,
  fieldName: string,
  strict: boolean,
): number | undefined {
  if (value === undefined || value === null) return undefined;
  let parsed: number;
  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    parsed = Number(trimmed);
  } else {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a number`);
    }
    return undefined;
  }
  if (!Number.isFinite(parsed) || (strict && parsed < 0)) {
    if (strict) {
      throw new BadRequestException(`${fieldName} filter must be a non-negative number`);
    }
    return undefined;
  }
  return parsed;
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

export function parseLeadFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): LeadFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_LEAD_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
  }

  const statusValues = parseEnumFilter(raw.leadStatus, LEAD_STATUSES, 'leadStatus', strict);
  const sourceValues = parseEnumFilter(raw.leadSource, LEAD_SOURCES, 'leadSource', strict);
  const ratingValues = parseEnumFilter(raw.rating, LEAD_RATINGS, 'rating', strict);

  return {
    search: parseOptionalString(raw.search, 'search', strict),
    leadStatus: statusValues.length > 0 ? statusValues : undefined,
    leadSource: sourceValues.length > 0 ? sourceValues : undefined,
    rating: ratingValues.length > 0 ? ratingValues : undefined,
    industry: parseOptionalString(raw.industry, 'industry', strict),
    ownerId: parseOptionalString(raw.ownerId, 'ownerId', strict),
    country: parseOptionalString(raw.country, 'country', strict),
    city: parseOptionalString(raw.city, 'city', strict),
    emailOptOut: parseOptionalBoolean(raw.emailOptOut, 'emailOptOut', strict),
    minRevenue: parseOptionalNumber(raw.minRevenue, 'minRevenue', strict),
    maxRevenue: parseOptionalNumber(raw.maxRevenue, 'maxRevenue', strict),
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

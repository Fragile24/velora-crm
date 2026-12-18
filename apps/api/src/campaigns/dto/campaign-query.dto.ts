import { BadRequestException } from '@nestjs/common';
import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type {
  CampaignStatus,
  CampaignType,
} from '../../generated/prisma/client.js';
import {
  CAMPAIGN_SORT_FIELDS,
  CAMPAIGN_STATUSES,
  CAMPAIGN_TYPES,
  type CampaignSortField,
} from '../campaigns.constants.js';

export interface CampaignFilterParams {
  search?: string;
  type?: CampaignType[];
  status?: CampaignStatus[];
  ownerId?: string;
  startFrom?: Date;
  startTo?: Date;
  minBudget?: number;
  maxBudget?: number;
}

export interface CampaignListQuery extends CampaignFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: CampaignSortField;
  sortOrder: SortOrder;
}

const ALLOWED_CAMPAIGN_FILTER_KEYS = new Set([
  'search',
  'type',
  'status',
  'ownerId',
  'startFrom',
  'startTo',
  'minBudget',
  'maxBudget',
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

export function parseCampaignFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): CampaignFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_CAMPAIGN_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
  }

  const typeValues = parseEnumFilter(raw.type, CAMPAIGN_TYPES, 'type', strict);
  const statusValues = parseEnumFilter(raw.status, CAMPAIGN_STATUSES, 'status', strict);

  return {
    search: parseOptionalString(raw.search, 'search', strict),
    type: typeValues.length > 0 ? typeValues : undefined,
    status: statusValues.length > 0 ? statusValues : undefined,
    ownerId: parseOptionalString(raw.ownerId, 'ownerId', strict),
    startFrom: parseOptionalDate(raw.startFrom, false, 'startFrom', strict),
    startTo: parseOptionalDate(raw.startTo, true, 'startTo', strict),
    minBudget: parseOptionalNumber(raw.minBudget, 'minBudget', strict),
    maxBudget: parseOptionalNumber(raw.maxBudget, 'maxBudget', strict),
  };
}

export function parseCampaignListQuery(
  raw: Record<string, string | string[] | undefined>,
): CampaignListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: CampaignSortField = CAMPAIGN_SORT_FIELDS.includes(
    candidateSort as CampaignSortField,
  )
    ? (candidateSort as CampaignSortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseCampaignFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

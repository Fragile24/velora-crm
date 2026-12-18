import { BadRequestException } from '@nestjs/common';
import {
  parsePagination,
  parseSortOrder,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type { DealStage } from '../../generated/prisma/client.js';
import {
  DEAL_SORT_FIELDS,
  DEAL_STAGES,
  type DealSortField,
} from '../deals.constants.js';

export interface DealFilterParams {
  search?: string;
  stage?: DealStage[];
  ownerId?: string;
  accountId?: string;
  minValue?: number;
  maxValue?: number;
  expectedCloseFrom?: Date;
  expectedCloseTo?: Date;
}

export interface DealListQuery extends DealFilterParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: DealSortField;
  sortOrder: SortOrder;
}

const ALLOWED_DEAL_FILTER_KEYS = new Set([
  'search',
  'stage',
  'ownerId',
  'accountId',
  'minValue',
  'maxValue',
  'expectedCloseFrom',
  'expectedCloseTo',
]);

// Filter values are in major units. BigInt storage safely covers 2-decimal
// amounts up to Number.MAX_SAFE_INTEGER / 100.
const MAX_DEAL_VALUE = 90_071_992_547_409.9;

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
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_DEAL_VALUE) {
    if (strict) {
      throw new BadRequestException(
        `${fieldName} filter must be between 0 and ${MAX_DEAL_VALUE}`,
      );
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

export function parseDealFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
  strict = false,
): DealFilterParams {
  if (strict && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new BadRequestException('filters must be an object');
  }
  if (strict) {
    for (const key of Object.keys(raw)) {
      if (!ALLOWED_DEAL_FILTER_KEYS.has(key)) {
        throw new BadRequestException(`Unknown filter key: ${key}`);
      }
    }
    if (raw.stage !== undefined) {
      if (typeof raw.stage !== 'string' && !Array.isArray(raw.stage)) {
        throw new BadRequestException('Invalid stage filter');
      }
      if (
        Array.isArray(raw.stage) &&
        raw.stage.some((entry) => typeof entry !== 'string')
      ) {
        throw new BadRequestException('Invalid stage filter');
      }
    }
  }

  const tokens = splitCsvValues(raw.stage as string | string[] | undefined);
  const stageValues: DealStage[] = [];
  for (const token of tokens) {
    if (DEAL_STAGES.includes(token as DealStage)) {
      stageValues.push(token as DealStage);
    } else if (strict) {
      throw new BadRequestException(`Invalid stage filter value: ${token}`);
    }
  }

  return {
    search: parseOptionalString(raw.search, 'search', strict),
    stage: stageValues.length > 0 ? stageValues : undefined,
    ownerId: parseOptionalString(raw.ownerId, 'ownerId', strict),
    accountId: parseOptionalString(raw.accountId, 'accountId', strict),
    minValue: parseOptionalNumber(raw.minValue, 'minValue', strict),
    maxValue: parseOptionalNumber(raw.maxValue, 'maxValue', strict),
    expectedCloseFrom: parseOptionalDate(
      raw.expectedCloseFrom,
      false,
      'expectedCloseFrom',
      strict,
    ),
    expectedCloseTo: parseOptionalDate(
      raw.expectedCloseTo,
      true,
      'expectedCloseTo',
      strict,
    ),
  };
}

export function parseDealListQuery(
  raw: Record<string, string | string[] | undefined>,
): DealListQuery {
  const pagination = parsePagination(
    typeof raw.page === 'string' ? raw.page : undefined,
    typeof raw.pageSize === 'string' ? raw.pageSize : undefined,
  );

  const candidateSort = typeof raw.sortBy === 'string' ? raw.sortBy : undefined;
  const sortBy: DealSortField = DEAL_SORT_FIELDS.includes(
    candidateSort as DealSortField,
  )
    ? (candidateSort as DealSortField)
    : 'createdAt';

  const sortOrder = parseSortOrder(
    typeof raw.sortOrder === 'string' ? raw.sortOrder : undefined,
  );

  return {
    ...parseDealFilterParams(raw),
    ...pagination,
    sortBy,
    sortOrder,
  };
}

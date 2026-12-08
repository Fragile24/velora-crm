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
  companyId?: string;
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

export function parseDealFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): DealFilterParams {
  const stageValues = splitCsvValues(
    raw.stage as string | string[] | undefined,
  ).filter((item): item is DealStage =>
    DEAL_STAGES.includes(item as DealStage),
  );

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    stage: stageValues.length > 0 ? stageValues : undefined,
    ownerId: trimString(raw.ownerId),
    companyId: trimString(raw.companyId),
    minValue: parseOptionalNumber(
      raw.minValue as string | number | undefined,
    ),
    maxValue: parseOptionalNumber(
      raw.maxValue as string | number | undefined,
    ),
    expectedCloseFrom: parseOptionalDate(
      typeof raw.expectedCloseFrom === 'string'
        ? raw.expectedCloseFrom
        : undefined,
    ),
    expectedCloseTo: parseOptionalDate(
      typeof raw.expectedCloseTo === 'string'
        ? raw.expectedCloseTo
        : undefined,
      true,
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

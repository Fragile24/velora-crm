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

export function parseCampaignFilterParams(
  raw: Record<string, string | string[] | boolean | number | undefined> = {},
): CampaignFilterParams {
  const typeValues = splitCsvValues(
    raw.type as string | string[] | undefined,
  ).filter((item): item is CampaignType =>
    CAMPAIGN_TYPES.includes(item as CampaignType),
  );
  const statusValues = splitCsvValues(
    raw.status as string | string[] | undefined,
  ).filter((item): item is CampaignStatus =>
    CAMPAIGN_STATUSES.includes(item as CampaignStatus),
  );

  const trimString = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    search: trimString(raw.search),
    type: typeValues.length > 0 ? typeValues : undefined,
    status: statusValues.length > 0 ? statusValues : undefined,
    ownerId: trimString(raw.ownerId),
    startFrom: parseOptionalDate(
      typeof raw.startFrom === 'string' ? raw.startFrom : undefined,
    ),
    startTo: parseOptionalDate(
      typeof raw.startTo === 'string' ? raw.startTo : undefined,
      true,
    ),
    minBudget: parseOptionalNumber(
      raw.minBudget as string | number | undefined,
    ),
    maxBudget: parseOptionalNumber(
      raw.maxBudget as string | number | undefined,
    ),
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

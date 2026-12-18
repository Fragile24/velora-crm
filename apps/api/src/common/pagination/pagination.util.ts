import { BadRequestException } from '@nestjs/common';

export type SortOrder = 'asc' | 'desc';

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export function parsePagination(
  rawPage?: string | number,
  rawPageSize?: string | number,
  options: { defaultPageSize?: number; maxPageSize?: number } = {},
): PaginationParams {
  const defaultPageSize = options.defaultPageSize ?? 25;
  const maxPageSize = options.maxPageSize ?? 100;

  const maxPage = 10_000;
  const parsedPage = Number(rawPage);
  const page =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.min(Math.floor(parsedPage), maxPage)
      : 1;

  const parsedSize = Number(rawPageSize);
  const pageSize =
    Number.isFinite(parsedSize) && parsedSize >= 1
      ? Math.min(Math.floor(parsedSize), maxPageSize)
      : defaultPageSize;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function parseSortOrder(rawOrder?: unknown): SortOrder {
  if (rawOrder === undefined || rawOrder === null || rawOrder === '') {
    return 'desc';
  }
  if (typeof rawOrder !== 'string') {
    throw new BadRequestException('sortOrder must be asc or desc');
  }
  const normalized = rawOrder.trim().toLowerCase();
  if (!normalized || normalized === 'desc') return 'desc';
  if (normalized === 'asc') return 'asc';
  throw new BadRequestException('sortOrder must be asc or desc');
}

export function buildPaginatedResponse<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): PaginatedResponse<T> {
  return {
    items,
    meta: {
      total,
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

import { BadRequestException } from '@nestjs/common';
import {
  parsePagination,
  parseSortOrder,
  type PaginationParams,
  type SortOrder,
} from '../../common/pagination/pagination.util.js';
import type { DocumentEntityType } from '../../generated/prisma/client.js';
import {
  DOCUMENT_ENTITY_TYPES,
  DOCUMENT_SORT_FIELDS,
  type DocumentSortField,
} from '../documents.constants.js';

export interface DocumentFilterParams {
  search?: string;
  entityType?: DocumentEntityType;
  entityId?: string;
  allowedEntityTypes?: DocumentEntityType[];
}

export interface DocumentListQuery
  extends PaginationParams, DocumentFilterParams {
  sortBy: DocumentSortField;
  sortOrder: SortOrder;
}

const ENTITY_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function readFirst(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function parseDocumentEntityType(value: unknown): DocumentEntityType {
  if (
    typeof value !== 'string' ||
    !DOCUMENT_ENTITY_TYPES.includes(value as DocumentEntityType)
  ) {
    throw new BadRequestException(
      `entityType must be one of ${DOCUMENT_ENTITY_TYPES.join(', ')}`,
    );
  }
  return value as DocumentEntityType;
}

export function parseDocumentEntityId(value: unknown): string {
  if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value.trim())) {
    throw new BadRequestException('entityId must be a valid record identifier');
  }
  return value.trim();
}

export function parseDocumentListQuery(
  rawQuery: Record<string, string | string[] | undefined>,
): DocumentListQuery {
  const pagination = parsePagination(
    readFirst(rawQuery.page),
    readFirst(rawQuery.pageSize),
  );
  const rawEntityType = readFirst(rawQuery.entityType);
  const rawEntityId = readFirst(rawQuery.entityId);
  const search = readFirst(rawQuery.search);

  const entityType = rawEntityType
    ? parseDocumentEntityType(rawEntityType)
    : undefined;
  const entityId = rawEntityId ? parseDocumentEntityId(rawEntityId) : undefined;

  if (entityId && !entityType) {
    throw new BadRequestException(
      'entityType is required when entityId is provided',
    );
  }

  const sortByRaw = readFirst(rawQuery.sortBy);
  const sortBy = DOCUMENT_SORT_FIELDS.includes(sortByRaw as DocumentSortField)
    ? (sortByRaw as DocumentSortField)
    : 'createdAt';

  return {
    ...pagination,
    ...(search ? { search: search.slice(0, 200) } : {}),
    entityType,
    entityId,
    sortBy,
    sortOrder: parseSortOrder(readFirst(rawQuery.sortOrder)),
  };
}

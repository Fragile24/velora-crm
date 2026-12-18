import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { DocumentEntityType, Prisma } from '../generated/prisma/client.js';
import type { DocumentListQuery } from './dto/document-query.dto.js';
import type { DocumentMetadataRow } from './dto/document-response.dto.js';
import {
  DOCUMENT_ENTITY_LABELS,
  type DocumentSortField,
} from './documents.constants.js';

const DOCUMENT_SELECT = {
  id: true,
  entityType: true,
  entityId: true,
  name: true,
  mimeType: true,
  sizeBytes: true,
  uploadedById: true,
  uploadedBy: { select: { id: true, name: true, email: true } },
  createdAt: true,
} as const;

type DocumentMetadata = Prisma.DocumentGetPayload<{
  select: typeof DOCUMENT_SELECT;
}>;

export interface CreateDocumentRecordInput {
  entityType: DocumentEntityType;
  entityId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  data: Uint8Array<ArrayBuffer>;
  uploadedById: string | null;
}

function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string {
  return (
    [firstName, lastName].filter((part) => Boolean(part)).join(' ') ||
    'Unnamed record'
  );
}

@Injectable()
export class DocumentsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findManyPaginated(query: DocumentListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);

      const [items, total] = await Promise.all([
        tx.document.findMany({
          where,
          select: DOCUMENT_SELECT,
          orderBy: this.buildOrderBy(query.sortBy, query.sortOrder),
          skip: query.skip,
          take: query.take,
        }),
        tx.document.count({ where }),
      ]);

      const entityNames = await this.resolveEntityNames(tx, tenantId, items);
      const rows: DocumentMetadataRow[] = items.map((item) => ({
        ...item,
        entityName:
          entityNames.get(`${item.entityType}:${item.entityId}`) ?? null,
      }));

      return { items: rows, total };
    });
  }

  async create(
    input: CreateDocumentRecordInput,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ): Promise<DocumentMetadataRow> {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      const entityName = await this.assertEntityExists(
        tx,
        tenantId,
        input.entityType,
        input.entityId,
      );

      const row = await tx.document.create({
        data: {
          tenantId,
          entityType: input.entityType,
          entityId: input.entityId,
          name: input.name,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes,
          data: input.data,
          uploadedById: input.uploadedById,
        },
        select: DOCUMENT_SELECT,
      });

      return {
        id: row.id,
        entityType: row.entityType,
        entityId: row.entityId,
        name: row.name,
        mimeType: row.mimeType,
        sizeBytes: row.sizeBytes,
        uploadedById: row.uploadedById,
        uploadedBy: row.uploadedBy ?? null,
        createdAt: row.createdAt,
        entityName,
      };
    };
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }

  findForDownload(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.document.findFirst({
        where: { id, tenantId },
        select: {
          id: true,
          entityType: true,
          name: true,
          mimeType: true,
          sizeBytes: true,
          data: true,
        },
      }),
    );
  }

  async findEntityTypeById(id: string): Promise<DocumentEntityType | null> {
    const row = await this.tenantDb.withTenant((tx, tenantId) =>
      tx.document.findFirst({
        where: { id, tenantId },
        select: { entityType: true },
      }),
    );
    return row?.entityType ?? null;
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.document.deleteMany({ where: { id, tenantId } });
      if (result.count === 0) {
        throw new NotFoundException('Document not found');
      }
      return { id, deleted: true };
    });
  }

  private buildWhereClause(
    tenantId: string,
    filters: DocumentListQuery,
  ): Prisma.DocumentWhereInput {
    const where: Prisma.DocumentWhereInput = { tenantId };

    if (filters.entityType) {
      where.entityType = filters.entityType;
    } else if (filters.allowedEntityTypes) {
      where.entityType = { in: filters.allowedEntityTypes };
    }
    if (filters.entityId) {
      where.entityId = filters.entityId;
    }
    if (filters.search) {
      where.name = { contains: filters.search, mode: 'insensitive' };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: DocumentSortField,
    sortOrder: Prisma.SortOrder,
  ): Prisma.DocumentOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private async resolveEntityNames(
    tx: TenantTransactionClient,
    tenantId: string,
    items: DocumentMetadata[],
  ): Promise<Map<string, string>> {
    const idsByType = new Map<DocumentEntityType, Set<string>>();
    for (const item of items) {
      const ids = idsByType.get(item.entityType) ?? new Set<string>();
      ids.add(item.entityId);
      idsByType.set(item.entityType, ids);
    }

    const names = new Map<string, string>();

    for (const [entityType, ids] of idsByType) {
      const idList = [...ids];

      switch (entityType) {
        case 'LEAD': {
          const rows = await tx.lead.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, firstName: true, lastName: true },
          });
          for (const row of rows) {
            names.set(
              `LEAD:${row.id}`,
              displayName(row.firstName, row.lastName),
            );
          }
          break;
        }
        case 'CONTACT': {
          const rows = await tx.contact.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, firstName: true, lastName: true },
          });
          for (const row of rows) {
            names.set(
              `CONTACT:${row.id}`,
              displayName(row.firstName, row.lastName),
            );
          }
          break;
        }
        case 'ACCOUNT': {
          const rows = await tx.account.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, name: true },
          });
          for (const row of rows) {
            names.set(`ACCOUNT:${row.id}`, row.name);
          }
          break;
        }
        case 'DEAL': {
          const rows = await tx.deal.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, title: true },
          });
          for (const row of rows) {
            names.set(`DEAL:${row.id}`, row.title);
          }
          break;
        }
        case 'CAMPAIGN': {
          const rows = await tx.campaign.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, name: true },
          });
          for (const row of rows) {
            names.set(`CAMPAIGN:${row.id}`, row.name);
          }
          break;
        }
        case 'ACTIVITY': {
          const rows = await tx.activity.findMany({
            where: { tenantId, id: { in: idList } },
            select: { id: true, subject: true },
          });
          for (const row of rows) {
            names.set(`ACTIVITY:${row.id}`, row.subject);
          }
          break;
        }
      }
    }

    return names;
  }

  private async assertEntityExists(
    tx: TenantTransactionClient,
    tenantId: string,
    entityType: DocumentEntityType,
    entityId: string,
  ): Promise<string> {
    let name: string | null = null;

    switch (entityType) {
      case 'LEAD': {
        const row = await tx.lead.findFirst({
          where: { id: entityId, tenantId },
          select: { firstName: true, lastName: true },
        });
        if (row) name = displayName(row.firstName, row.lastName);
        break;
      }
      case 'CONTACT': {
        const row = await tx.contact.findFirst({
          where: { id: entityId, tenantId },
          select: { firstName: true, lastName: true },
        });
        if (row) name = displayName(row.firstName, row.lastName);
        break;
      }
      case 'ACCOUNT': {
        const row = await tx.account.findFirst({
          where: { id: entityId, tenantId },
          select: { name: true },
        });
        if (row) name = row.name;
        break;
      }
      case 'DEAL': {
        const row = await tx.deal.findFirst({
          where: { id: entityId, tenantId },
          select: { title: true },
        });
        if (row) name = row.title;
        break;
      }
      case 'CAMPAIGN': {
        const row = await tx.campaign.findFirst({
          where: { id: entityId, tenantId },
          select: { name: true },
        });
        if (row) name = row.name;
        break;
      }
      case 'ACTIVITY': {
        const row = await tx.activity.findFirst({
          where: { id: entityId, tenantId },
          select: { subject: true },
        });
        if (row) name = row.subject;
        break;
      }
    }

    if (!name) {
      throw new NotFoundException(
        `${DOCUMENT_ENTITY_LABELS[entityType]} not found in this workspace`,
      );
    }

    return name;
  }
}

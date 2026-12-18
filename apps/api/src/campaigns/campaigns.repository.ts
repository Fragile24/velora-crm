import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { RecordHistoryService } from '../history/record-history.service.js';
import { CAMPAIGN_HISTORY_FIELDS } from './campaigns.history.js';
import type { CampaignSortField } from './campaigns.constants.js';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/create-campaign.dto.js';
import type { ResolvedBulkTarget } from './dto/campaign-bulk.dto.js';
import type {
  CampaignFilterParams,
  CampaignListQuery,
} from './dto/campaign-query.dto.js';

const OWNER_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
} as const;

const MASS_UPDATE_BATCH_SIZE = 1_000;

@Injectable()
export class CampaignsRepository {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly history: RecordHistoryService,
  ) {}

  findManyPaginated(query: CampaignListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.campaign.findMany({
          where,
          include: OWNER_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.campaign.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.campaign.findFirst({
        where: { id, tenantId },
        include: OWNER_INCLUDE,
      }),
    );
  }

  async create(data: CreateCampaignDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        const created = await tx.campaign.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            name: data.name,
          },
          include: OWNER_INCLUDE,
        });
        await this.history.recordCreate(tx, tenantId, 'CAMPAIGN', created.id);
        return created;
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(id: string, data: UpdateCampaignDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.campaign.findFirst({
          where: { id, tenantId },
          include: OWNER_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException('Campaign not found');
        }
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        const mapped = this.mapWriteData(data);
        const effectiveStart =
          mapped.startDate !== undefined ? mapped.startDate : existing.startDate;
        const effectiveEnd =
          mapped.endDate !== undefined ? mapped.endDate : existing.endDate;
        if (effectiveStart && effectiveEnd && effectiveEnd < effectiveStart) {
          throw new BadRequestException('End Date must be after Start Date');
        }
        const updated = await tx.campaign.update({
          where: { id },
          data: mapped,
          include: OWNER_INCLUDE,
        });
        await this.history.recordUpdates(
          tx,
          tenantId,
          'CAMPAIGN',
          [{ entityId: id, before: existing, after: updated }],
          CAMPAIGN_HISTORY_FIELDS,
        );
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: 'Campaign not found' });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.campaign.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Campaign not found');
      }
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'CAMPAIGN', entityId: id },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'CAMPAIGN', entityId: id },
      });
      await this.history.recordDeletes(tx, tenantId, 'CAMPAIGN', [id]);
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.CampaignUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);
      const toDate = (value: unknown): Date | null => {
        if (value === null || value === undefined) return null;
        if (value instanceof Date) return value;
        if (typeof value === 'string' || typeof value === 'number') {
          const parsed = new Date(value);
          return Number.isNaN(parsed.getTime()) ? null : parsed;
        }
        return null;
      };
      const validateDates =
        data.startDate !== undefined || data.endDate !== undefined;
      const incomingStart =
        data.startDate !== undefined ? toDate(data.startDate) : undefined;
      const incomingEnd =
        data.endDate !== undefined ? toDate(data.endDate) : undefined;

      let updatedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const batch: Prisma.CampaignGetPayload<{
          include: typeof OWNER_INCLUDE;
        }>[] = await tx.campaign.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          include: OWNER_INCLUDE,
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (batch.length === 0) break;
        lastId = batch[batch.length - 1].id;
        if (validateDates) {
          const invalid = batch.some((campaign) => {
            const start =
              incomingStart !== undefined ? incomingStart : campaign.startDate;
            const end = incomingEnd !== undefined ? incomingEnd : campaign.endDate;
            return Boolean(start && end && end.getTime() < start.getTime());
          });
          if (invalid) {
            throw new BadRequestException('End Date must be after Start Date');
          }
        }
        const batchIds = batch.map((campaign) => campaign.id);
        const result = await tx.campaign.updateMany({
          where: { tenantId, id: { in: batchIds } },
          data,
        });
        updatedCount += result.count;

        const after = await tx.campaign.findMany({
          where: { tenantId, id: { in: batchIds } },
          include: OWNER_INCLUDE,
        });
        const afterById = new Map(
          after.map((campaign) => [campaign.id, campaign]),
        );
        await this.history.recordUpdates(
          tx,
          tenantId,
          'CAMPAIGN',
          batch.flatMap((campaign) => {
            const updated = afterById.get(campaign.id);
            return updated
              ? [{ entityId: campaign.id, before: campaign, after: updated }]
              : [];
          }),
          CAMPAIGN_HISTORY_FIELDS,
          { isBulk: true },
        );
        if (batch.length < MASS_UPDATE_BATCH_SIZE) break;
      }

      return { updatedCount };
    }, { timeout: 30_000 });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      let deletedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const rows: { id: string }[] = await tx.campaign.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          select: { id: true },
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        const deletedIds = rows.map((campaign) => campaign.id);
        const result = await tx.campaign.deleteMany({
          where: { tenantId, id: { in: deletedIds } },
        });
        deletedCount += result.count;
        await tx.note.deleteMany({
          where: {
            tenantId,
            entityType: 'CAMPAIGN',
            entityId: { in: deletedIds },
          },
        });
        await tx.document.deleteMany({
          where: {
            tenantId,
            entityType: 'CAMPAIGN',
            entityId: { in: deletedIds },
          },
        });
        await this.history.recordDeletes(tx, tenantId, 'CAMPAIGN', deletedIds, {
          isBulk: true,
        });
        if (rows.length < MASS_UPDATE_BATCH_SIZE) break;
      }
      return { deletedCount };
    }, { timeout: 30_000 });
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: CampaignSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.campaign.findMany({
        where,
        include: OWNER_INCLUDE,
        orderBy,
        take: 10_000,
      });
    });
  }

  private async ensureOwnerInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    ownerId: string,
  ): Promise<void> {
    const member = await tx.tenantMember.findFirst({
      where: { tenantId, userId: ownerId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Campaign owner not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.CampaignWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: CampaignFilterParams,
  ): Prisma.CampaignWhereInput {
    const where: Prisma.CampaignWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { owner: { is: { name: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    if (filters.type?.length) {
      where.type = { in: filters.type };
    }
    if (filters.status?.length) {
      where.status = { in: filters.status };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.startFrom !== undefined || filters.startTo !== undefined) {
      where.startDate = {
        ...(filters.startFrom !== undefined
          ? { gte: filters.startFrom }
          : {}),
        ...(filters.startTo !== undefined ? { lte: filters.startTo } : {}),
      };
    }
    if (filters.minBudget !== undefined || filters.maxBudget !== undefined) {
      where.budget = {
        ...(filters.minBudget !== undefined ? { gte: filters.minBudget } : {}),
        ...(filters.maxBudget !== undefined ? { lte: filters.maxBudget } : {}),
      };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: CampaignSortField,
    sortOrder: SortOrder,
  ): Prisma.CampaignOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateCampaignDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.startDate !== undefined
        ? { startDate: input.startDate ? new Date(input.startDate) : null }
        : {}),
      ...(input.endDate !== undefined
        ? { endDate: input.endDate ? new Date(input.endDate) : null }
        : {}),
      ...(input.budget !== undefined ? { budget: input.budget } : {}),
      ...(input.expectedRevenue !== undefined
        ? { expectedRevenue: input.expectedRevenue }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    };
  }
}

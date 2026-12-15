import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { RecordHistoryService } from '../history/record-history.service.js';
import { DEAL_HISTORY_FIELDS } from './deals.history.js';
import type {
  CreateDealDto,
  UpdateDealDto,
} from './dto/create-deal.dto.js';
import type { ResolvedBulkTarget } from './dto/deal-bulk.dto.js';
import type {
  DealFilterParams,
  DealListQuery,
} from './dto/deal-query.dto.js';
import type { DealSortField } from './deals.constants.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  account: { select: { id: true, name: true } },
  contact: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      title: true,
    },
  },
} as const;

@Injectable()
export class DealsRepository {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly history: RecordHistoryService,
  ) {}

  findManyPaginated(query: DealListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.deal.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.deal.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.deal.findFirst({
        where: { id, tenantId },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(data: CreateDealDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.accountId) {
          await this.ensureAccountInTenant(tx, tenantId, data.accountId);
        }
        if (data.contactId) {
          await this.ensureContactInTenant(tx, tenantId, data.contactId);
        }

        const created = await tx.deal.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            title: data.title,
          },
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordCreate(tx, tenantId, 'DEAL', created.id);
        return created;
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(id: string, data: UpdateDealDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.deal.findFirst({
          where: { id, tenantId },
          include: RELATIONS_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException('Deal not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.accountId) {
          await this.ensureAccountInTenant(tx, tenantId, data.accountId);
        }
        if (data.contactId) {
          await this.ensureContactInTenant(tx, tenantId, data.contactId);
        }

        const updated = await tx.deal.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordUpdates(
          tx,
          tenantId,
          'DEAL',
          [{ entityId: id, before: existing, after: updated }],
          DEAL_HISTORY_FIELDS,
        );
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: 'Deal not found' });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const cascadedActivities = await tx.activity.findMany({
        where: { tenantId, dealId: id },
        select: { id: true },
      });
      const activityIds = cascadedActivities.map((activity) => activity.id);

      const result = await tx.deal.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Deal not found');
      }
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'DEAL', entityId: id },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'DEAL', entityId: id },
      });
      if (activityIds.length > 0) {
        await tx.note.deleteMany({
          where: { tenantId, entityType: 'ACTIVITY', entityId: { in: activityIds } },
        });
        await tx.document.deleteMany({
          where: { tenantId, entityType: 'ACTIVITY', entityId: { in: activityIds } },
        });
        await this.history.recordDeletes(tx, tenantId, 'ACTIVITY', activityIds);
      }
      await this.history.recordDeletes(tx, tenantId, 'DEAL', [id]);
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.DealUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);
      const before = await tx.deal.findMany({
        where,
        include: RELATIONS_INCLUDE,
      });
      if (before.length === 0) {
        return { updatedCount: 0 };
      }
      const targetIds = before.map((deal) => deal.id);
      const result = await tx.deal.updateMany({
        where: { tenantId, id: { in: targetIds } },
        data,
      });

      const after = await tx.deal.findMany({
        where: { tenantId, id: { in: targetIds } },
        include: RELATIONS_INCLUDE,
      });
      const afterById = new Map(after.map((deal) => [deal.id, deal]));
      await this.history.recordUpdates(
        tx,
        tenantId,
        'DEAL',
        before.flatMap((deal) => {
          const updated = afterById.get(deal.id);
          return updated
            ? [{ entityId: deal.id, before: deal, after: updated }]
            : [];
        }),
        DEAL_HISTORY_FIELDS,
        { isBulk: true },
      );

      return { updatedCount: result.count };
    });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const deleted = await tx.deal.findMany({
        where,
        select: { id: true },
      });
      if (deleted.length === 0) {
        return { deletedCount: 0 };
      }
      const deletedIds = deleted.map((deal) => deal.id);
      const cascadedActivities = await tx.activity.findMany({
        where: { tenantId, dealId: { in: deletedIds } },
        select: { id: true },
      });
      const activityIds = cascadedActivities.map((activity) => activity.id);

      const result = await tx.deal.deleteMany({
        where: { tenantId, id: { in: deletedIds } },
      });
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'DEAL', entityId: { in: deletedIds } },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'DEAL', entityId: { in: deletedIds } },
      });
      if (activityIds.length > 0) {
        await tx.note.deleteMany({
          where: { tenantId, entityType: 'ACTIVITY', entityId: { in: activityIds } },
        });
        await tx.document.deleteMany({
          where: { tenantId, entityType: 'ACTIVITY', entityId: { in: activityIds } },
        });
        await this.history.recordDeletes(tx, tenantId, 'ACTIVITY', activityIds, {
          isBulk: true,
        });
      }
      await this.history.recordDeletes(tx, tenantId, 'DEAL', deletedIds, {
        isBulk: true,
      });
      return { deletedCount: result.count };
    });
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: DealSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.deal.findMany({
        where,
        include: RELATIONS_INCLUDE,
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
      throw new NotFoundException('Deal owner not found in this workspace');
    }
  }

  private async ensureAccountInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    accountId: string,
  ): Promise<void> {
    const account = await tx.account.findFirst({
      where: { id: accountId, tenantId },
      select: { id: true },
    });
    if (!account) {
      throw new NotFoundException('Account not found in this workspace');
    }
  }

  private async ensureContactInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    contactId: string,
  ): Promise<void> {
    const contact = await tx.contact.findFirst({
      where: { id: contactId, tenantId },
      select: { id: true },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.DealWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: DealFilterParams,
  ): Prisma.DealWhereInput {
    const where: Prisma.DealWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        {
          account: {
            is: { name: { contains: q, mode: 'insensitive' } },
          },
        },
        {
          contact: {
            is: { firstName: { contains: q, mode: 'insensitive' } },
          },
        },
        {
          contact: {
            is: { lastName: { contains: q, mode: 'insensitive' } },
          },
        },
        {
          contact: {
            is: { email: { contains: q, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (filters.stage?.length) {
      where.stage = { in: filters.stage };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.accountId) {
      where.accountId = filters.accountId;
    }
    if (filters.minValue !== undefined || filters.maxValue !== undefined) {
      where.valueCents = {
        ...(filters.minValue !== undefined
          ? { gte: Math.round(filters.minValue * 100) }
          : {}),
        ...(filters.maxValue !== undefined
          ? { lte: Math.round(filters.maxValue * 100) }
          : {}),
      };
    }
    if (
      filters.expectedCloseFrom !== undefined ||
      filters.expectedCloseTo !== undefined
    ) {
      where.expectedCloseAt = {
        ...(filters.expectedCloseFrom !== undefined
          ? { gte: filters.expectedCloseFrom }
          : {}),
        ...(filters.expectedCloseTo !== undefined
          ? { lte: filters.expectedCloseTo }
          : {}),
      };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: DealSortField,
    sortOrder: SortOrder,
  ): Prisma.DealOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateDealDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
      ...(input.contactId !== undefined ? { contactId: input.contactId } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.valueCents !== undefined
        ? { valueCents: input.valueCents }
        : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.stage !== undefined ? { stage: input.stage } : {}),
      ...(input.expectedCloseAt !== undefined
        ? {
            expectedCloseAt: input.expectedCloseAt
              ? new Date(input.expectedCloseAt)
              : null,
          }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    };
  }
}

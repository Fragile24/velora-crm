import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { RecordHistoryService } from '../history/record-history.service.js';
import { ACTIVITY_HISTORY_FIELDS } from './activities.history.js';
import {
  ACTIVITY_MODULE_CONFIG,
  type ActivityModuleType,
  type ActivitySortField,
} from './activities.constants.js';
import type {
  CreateActivityDto,
  UpdateActivityDto,
} from './dto/create-activity.dto.js';
import type { ResolvedBulkTarget } from './dto/activity-bulk.dto.js';
import type {
  ActivityFilterParams,
  ActivityListQuery,
} from './dto/activity-query.dto.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  account: { select: { id: true, name: true } },
  contact: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
  deal: { select: { id: true, title: true } },
} as const;

const MASS_UPDATE_BATCH_SIZE = 1_000;

@Injectable()
export class ActivitiesRepository {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly history: RecordHistoryService,
  ) {}

  findManyPaginated(moduleType: ActivityModuleType, query: ActivityListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, moduleType, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.activity.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.activity.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(moduleType: ActivityModuleType, id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.activity.findFirst({
        where: { id, tenantId, type: moduleType },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(moduleType: ActivityModuleType, data: CreateActivityDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        await this.validateRelations(tx, tenantId, data);

        const mapped = this.mapWriteData(data);
        if (data.status === 'COMPLETED' && data.completedAt === undefined) {
          mapped.completedAt = new Date();
        }
        const created = await tx.activity.create({
          data: {
            tenantId,
            type: moduleType,
            ...mapped,
            subject: data.subject,
          },
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordCreate(
          tx,
          tenantId,
          'ACTIVITY',
          created.id,
        );
        return created;
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(
    moduleType: ActivityModuleType,
    id: string,
    data: UpdateActivityDto,
  ) {
    const label = ACTIVITY_MODULE_CONFIG[moduleType].singular;
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.activity.findFirst({
          where: { id, tenantId, type: moduleType },
          include: RELATIONS_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException(`${label} not found`);
        }

        await this.validateRelations(tx, tenantId, data);

        const mapped = this.mapWriteData(data);
        if (
          existing.status !== 'COMPLETED' &&
          mapped.status === 'COMPLETED' &&
          mapped.completedAt === undefined
        ) {
          mapped.completedAt = new Date();
        }
        const effectiveStart =
          mapped.startAt !== undefined ? mapped.startAt : existing.startAt;
        const effectiveEnd =
          mapped.endAt !== undefined ? mapped.endAt : existing.endAt;
        if (effectiveStart && effectiveEnd && effectiveEnd <= effectiveStart) {
          throw new BadRequestException('End must be after Start');
        }

        const updated = await tx.activity.update({
          where: { id },
          data: mapped,
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordUpdates(
          tx,
          tenantId,
          'ACTIVITY',
          [{ entityId: id, before: existing, after: updated }],
          ACTIVITY_HISTORY_FIELDS,
        );
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: `${label} not found` });
    }
  }

  remove(moduleType: ActivityModuleType, id: string) {
    const label = ACTIVITY_MODULE_CONFIG[moduleType].singular;
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.activity.deleteMany({
        where: { id, tenantId, type: moduleType },
      });
      if (result.count === 0) {
        throw new NotFoundException(`${label} not found`);
      }
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'ACTIVITY', entityId: id },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'ACTIVITY', entityId: id },
      });
      await this.history.recordDeletes(tx, tenantId, 'ACTIVITY', [id]);
      return { id, deleted: true };
    });
  }

  massUpdate(
    moduleType: ActivityModuleType,
    target: ResolvedBulkTarget,
    data: Prisma.ActivityUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, moduleType, target);
      const startAtDate = data.startAt instanceof Date ? data.startAt : null;
      let updatedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const batch: Prisma.ActivityGetPayload<{
          include: typeof RELATIONS_INCLUDE;
        }>[] = await tx.activity.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          include: RELATIONS_INCLUDE,
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (batch.length === 0) break;
        lastId = batch[batch.length - 1].id;
        if (startAtDate) {
          const invalid = batch.some(
            (activity) =>
              activity.endAt !== null &&
              activity.endAt !== undefined &&
              activity.endAt.getTime() <= startAtDate.getTime(),
          );
          if (invalid) {
            throw new BadRequestException('End must be after Start');
          }
        }
        const batchIds = batch.map((activity) => activity.id);
        if (data.status === 'COMPLETED' && data.completedAt instanceof Date) {
          const { completedAt: _completedAt, ...dataWithoutCompletedAt } = data;
          const completedIds = batch
            .filter((activity) => activity.status === 'COMPLETED')
            .map((activity) => activity.id);
          const newlyCompletedIds = batchIds.filter(
            (id) => !completedIds.includes(id),
          );
          if (completedIds.length > 0) {
            const result = await tx.activity.updateMany({
              where: { tenantId, type: moduleType, id: { in: completedIds } },
              data: dataWithoutCompletedAt,
            });
            updatedCount += result.count;
          }
          if (newlyCompletedIds.length > 0) {
            const result = await tx.activity.updateMany({
              where: {
                tenantId,
                type: moduleType,
                id: { in: newlyCompletedIds },
              },
              data,
            });
            updatedCount += result.count;
          }
        } else {
          const result = await tx.activity.updateMany({
            where: { tenantId, type: moduleType, id: { in: batchIds } },
            data,
          });
          updatedCount += result.count;
        }

        const after = await tx.activity.findMany({
          where: {
            tenantId,
            type: moduleType,
            id: { in: batchIds },
          },
          include: RELATIONS_INCLUDE,
        });
        const afterById = new Map(
          after.map((activity) => [activity.id, activity]),
        );
        await this.history.recordUpdates(
          tx,
          tenantId,
          'ACTIVITY',
          batch.flatMap((activity) => {
            const updated = afterById.get(activity.id);
            return updated
              ? [{ entityId: activity.id, before: activity, after: updated }]
              : [];
          }),
          ACTIVITY_HISTORY_FIELDS,
          { isBulk: true },
        );
        if (batch.length < MASS_UPDATE_BATCH_SIZE) break;
      }

      return { updatedCount };
    }, { timeout: 30_000 });
  }

  massDelete(moduleType: ActivityModuleType, target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, moduleType, target);
      let deletedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const rows: { id: string }[] = await tx.activity.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          select: { id: true },
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        const deletedIds = rows.map((activity) => activity.id);
        const result = await tx.activity.deleteMany({
          where: { tenantId, type: moduleType, id: { in: deletedIds } },
        });
        deletedCount += result.count;
        await tx.note.deleteMany({
          where: {
            tenantId,
            entityType: 'ACTIVITY',
            entityId: { in: deletedIds },
          },
        });
        await tx.document.deleteMany({
          where: {
            tenantId,
            entityType: 'ACTIVITY',
            entityId: { in: deletedIds },
          },
        });
        await this.history.recordDeletes(tx, tenantId, 'ACTIVITY', deletedIds, {
          isBulk: true,
        });
        if (rows.length < MASS_UPDATE_BATCH_SIZE) break;
      }
      return { deletedCount };
    }, { timeout: 30_000 });
  }

  findForExport(
    moduleType: ActivityModuleType,
    target: ResolvedBulkTarget,
    sortBy: ActivitySortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, moduleType, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.activity.findMany({
        where,
        include: RELATIONS_INCLUDE,
        orderBy,
        take: 10_000,
      });
    });
  }

  private async validateRelations(
    tx: TenantTransactionClient,
    tenantId: string,
    data: UpdateActivityDto,
  ): Promise<void> {
    if (data.ownerId) {
      await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
    }
    if (data.accountId) {
      const account = await tx.account.findFirst({
        where: { id: data.accountId, tenantId },
        select: { id: true },
      });
      if (!account) {
        throw new NotFoundException('Account not found in this workspace');
      }
    }
    if (data.contactId) {
      const contact = await tx.contact.findFirst({
        where: { id: data.contactId, tenantId },
        select: { id: true },
      });
      if (!contact) {
        throw new NotFoundException('Contact not found in this workspace');
      }
    }
    if (data.dealId) {
      const deal = await tx.deal.findFirst({
        where: { id: data.dealId, tenantId },
        select: { id: true },
      });
      if (!deal) {
        throw new NotFoundException('Deal not found in this workspace');
      }
    }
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
      throw new NotFoundException('Owner not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    moduleType: ActivityModuleType,
    target: ResolvedBulkTarget,
  ): Prisma.ActivityWhereInput {
    if (target.ids) {
      return { tenantId, type: moduleType, id: { in: target.ids } };
    }
    return this.buildWhereClause(
      tenantId,
      moduleType,
      target.filters ?? {},
    );
  }

  private buildWhereClause(
    tenantId: string,
    moduleType: ActivityModuleType,
    filters: ActivityFilterParams,
  ): Prisma.ActivityWhereInput {
    const where: Prisma.ActivityWhereInput = {
      tenantId,
      type: moduleType,
    };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { subject: { contains: q, mode: 'insensitive' } },
        { body: { contains: q, mode: 'insensitive' } },
        { location: { contains: q, mode: 'insensitive' } },
        { callResult: { contains: q, mode: 'insensitive' } },
        { account: { is: { name: { contains: q, mode: 'insensitive' } } } },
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
        { deal: { is: { title: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    if (filters.status?.length) {
      where.status = { in: filters.status };
    }
    if (filters.priority?.length) {
      where.priority = { in: filters.priority };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.accountId) {
      where.accountId = filters.accountId;
    }
    if (filters.contactId) {
      where.contactId = filters.contactId;
    }
    if (filters.dealId) {
      where.dealId = filters.dealId;
    }
    if (filters.dueFrom !== undefined || filters.dueTo !== undefined) {
      where.dueAt = {
        ...(filters.dueFrom !== undefined ? { gte: filters.dueFrom } : {}),
        ...(filters.dueTo !== undefined ? { lte: filters.dueTo } : {}),
      };
    }
    if (filters.startFrom !== undefined || filters.startTo !== undefined) {
      where.startAt = {
        ...(filters.startFrom !== undefined
          ? { gte: filters.startFrom }
          : {}),
        ...(filters.startTo !== undefined ? { lte: filters.startTo } : {}),
      };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: ActivitySortField,
    sortOrder: SortOrder,
  ): Prisma.ActivityOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateActivityDto>) {
    return {
      ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
      ...(input.contactId !== undefined ? { contactId: input.contactId } : {}),
      ...(input.dealId !== undefined ? { dealId: input.dealId } : {}),
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.subject !== undefined ? { subject: input.subject } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.dueAt !== undefined
        ? { dueAt: input.dueAt ? new Date(input.dueAt) : null }
        : {}),
      ...(input.startAt !== undefined
        ? { startAt: input.startAt ? new Date(input.startAt) : null }
        : {}),
      ...(input.endAt !== undefined
        ? { endAt: input.endAt ? new Date(input.endAt) : null }
        : {}),
      ...(input.durationMinutes !== undefined
        ? { durationMinutes: input.durationMinutes }
        : {}),
      ...(input.callDirection !== undefined
        ? { callDirection: input.callDirection }
        : {}),
      ...(input.callResult !== undefined
        ? { callResult: input.callResult }
        : {}),
      ...(input.completedAt !== undefined
        ? {
            completedAt: input.completedAt
              ? new Date(input.completedAt)
              : null,
          }
        : {}),
    };
  }
}

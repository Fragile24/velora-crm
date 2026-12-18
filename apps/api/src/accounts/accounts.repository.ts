import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { RecordHistoryService } from '../history/record-history.service.js';
import { ACCOUNT_HISTORY_FIELDS } from './accounts.history.js';
import type {
  CreateAccountDto,
  UpdateAccountDto,
} from './dto/create-account.dto.js';
import type { ResolvedBulkTarget } from './dto/account-bulk.dto.js';
import type {
  AccountFilterParams,
  AccountListQuery,
} from './dto/account-query.dto.js';
import type { AccountSortField } from './accounts.constants.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  _count: { select: { contacts: true, deals: true } },
} as const;

const MASS_UPDATE_BATCH_SIZE = 1_000;

@Injectable()
export class AccountsRepository {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly history: RecordHistoryService,
  ) {}

  findManyPaginated(query: AccountListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.account.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.account.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.account.findFirst({
        where: { id, tenantId },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(
    data: CreateAccountDto,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      if (data.ownerId) {
        await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
      }

      const created = await tx.account.create({
        data: {
          tenantId,
          ...this.mapWriteData(data),
          name: data.name,
        },
        include: RELATIONS_INCLUDE,
      });
      await this.history.recordCreate(tx, tenantId, 'ACCOUNT', created.id);
      return created;
    };
    try {
      return outerTx && outerTenantId
        ? await run(outerTx, outerTenantId)
        : await this.tenantDb.withTenant(run);
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'An account with that domain already exists in this workspace',
      });
    }
  }

  async update(id: string, data: UpdateAccountDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.account.findFirst({
          where: { id, tenantId },
          include: RELATIONS_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException('Account not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }

        const updated = await tx.account.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
        await this.history.recordUpdates(
          tx,
          tenantId,
          'ACCOUNT',
          [{ entityId: id, before: existing, after: updated }],
          ACCOUNT_HISTORY_FIELDS,
        );
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'An account with that domain already exists in this workspace',
        notFound: 'Account not found',
      });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.account.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Account not found');
      }
      await tx.note.deleteMany({
        where: { tenantId, entityType: 'ACCOUNT', entityId: id },
      });
      await tx.document.deleteMany({
        where: { tenantId, entityType: 'ACCOUNT', entityId: id },
      });
      await this.history.recordDeletes(tx, tenantId, 'ACCOUNT', [id]);
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.AccountUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);

      let updatedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const batch: Prisma.AccountGetPayload<{
          include: typeof RELATIONS_INCLUDE;
        }>[] = await tx.account.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          include: RELATIONS_INCLUDE,
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (batch.length === 0) break;
        lastId = batch[batch.length - 1].id;
        const batchIds = batch.map((account) => account.id);
        const result = await tx.account.updateMany({
          where: { tenantId, id: { in: batchIds } },
          data,
        });
        updatedCount += result.count;

        const after = await tx.account.findMany({
          where: { tenantId, id: { in: batchIds } },
          include: RELATIONS_INCLUDE,
        });
        const afterById = new Map(
          after.map((account) => [account.id, account]),
        );
        await this.history.recordUpdates(
          tx,
          tenantId,
          'ACCOUNT',
          batch.flatMap((account) => {
            const updated = afterById.get(account.id);
            return updated
              ? [{ entityId: account.id, before: account, after: updated }]
              : [];
          }),
          ACCOUNT_HISTORY_FIELDS,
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
        const rows: { id: string }[] = await tx.account.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          select: { id: true },
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        const batchIds = rows.map((account) => account.id);
        const result = await tx.account.deleteMany({
          where: { tenantId, id: { in: batchIds } },
        });
        deletedCount += result.count;
        await tx.note.deleteMany({
          where: { tenantId, entityType: 'ACCOUNT', entityId: { in: batchIds } },
        });
        await tx.document.deleteMany({
          where: { tenantId, entityType: 'ACCOUNT', entityId: { in: batchIds } },
        });
        await this.history.recordDeletes(tx, tenantId, 'ACCOUNT', batchIds, {
          isBulk: true,
        });
        if (rows.length < MASS_UPDATE_BATCH_SIZE) break;
      }
      return { deletedCount };
    }, { timeout: 30_000 });
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: AccountSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.account.findMany({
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
      throw new NotFoundException('Account owner not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.AccountWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: AccountFilterParams,
  ): Prisma.AccountWhereInput {
    const where: Prisma.AccountWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { domain: { contains: q, mode: 'insensitive' } },
        { industry: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (filters.type?.length) {
      where.type = { in: filters.type };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.industry) {
      where.industry = { contains: filters.industry, mode: 'insensitive' };
    }
    if (filters.country) {
      where.country = { contains: filters.country, mode: 'insensitive' };
    }
    if (filters.city) {
      where.city = { contains: filters.city, mode: 'insensitive' };
    }
    if (filters.minRevenue !== undefined || filters.maxRevenue !== undefined) {
      where.annualRevenue = {
        ...(filters.minRevenue !== undefined
          ? { gte: filters.minRevenue }
          : {}),
        ...(filters.maxRevenue !== undefined
          ? { lte: filters.maxRevenue }
          : {}),
      };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: AccountSortField,
    sortOrder: SortOrder,
  ): Prisma.AccountOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateAccountDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.domain !== undefined ? { domain: input.domain } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.industry !== undefined ? { industry: input.industry } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.fax !== undefined ? { fax: input.fax } : {}),
      ...(input.website !== undefined ? { website: input.website } : {}),
      ...(input.noOfEmployees !== undefined
        ? { noOfEmployees: input.noOfEmployees }
        : {}),
      ...(input.annualRevenue !== undefined
        ? { annualRevenue: input.annualRevenue }
        : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.building !== undefined ? { building: input.building } : {}),
      ...(input.street !== undefined ? { street: input.street } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.state !== undefined ? { state: input.state } : {}),
      ...(input.zipCode !== undefined ? { zipCode: input.zipCode } : {}),
      ...(input.coordinates !== undefined
        ? { coordinates: input.coordinates }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    };
  }
}

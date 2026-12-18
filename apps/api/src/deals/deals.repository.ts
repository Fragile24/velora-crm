import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ZERO_DECIMAL_CURRENCIES,
  currencyMinorFactor,
} from '../common/money.js';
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

const MASS_UPDATE_BATCH_SIZE = 1_000;

function rescaleDealValueCents(
  valueCents: bigint | number,
  fromCurrency: string,
  toCurrency: string,
): bigint {
  const oldValue = BigInt(valueCents);
  const oldFactor = BigInt(currencyMinorFactor(fromCurrency));
  const newFactor = BigInt(currencyMinorFactor(toCurrency));
  if (oldFactor === newFactor) return oldValue;
  const numerator = oldValue * newFactor;
  const rounded = (numerator + oldFactor / 2n) / oldFactor;
  return rounded < 0n ? 0n : rounded;
}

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

  async create(
    data: CreateDealDto,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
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
    };
    try {
      return outerTx && outerTenantId
        ? await run(outerTx, outerTenantId)
        : await this.tenantDb.withTenant(run);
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

        const mapped = this.mapWriteData(data);
        if (
          data.currency !== undefined &&
          data.valueCents === undefined &&
          data.currency.toUpperCase() !== existing.currency.toUpperCase()
        ) {
          mapped.valueCents = rescaleDealValueCents(
            existing.valueCents,
            existing.currency,
            data.currency,
          );
        }
        const updated = await tx.deal.update({
          where: { id },
          data: mapped,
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
      const currencyChanged =
        typeof data.currency === 'string' &&
        data.valueCents === undefined;
      const targetCurrency =
        typeof data.currency === 'string' ? data.currency : null;
      const dataWithoutCurrency: Prisma.DealUncheckedUpdateManyInput = {
        ...data,
      };
      if (currencyChanged) {
        delete dataWithoutCurrency.currency;
      }

      let updatedCount = 0;
      let lastId: string | null = null;
      while (true) {
        const batch: Prisma.DealGetPayload<{
          include: typeof RELATIONS_INCLUDE;
        }>[] = await tx.deal.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          include: RELATIONS_INCLUDE,
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (batch.length === 0) break;
        lastId = batch[batch.length - 1].id;
        const batchIds = batch.map((deal) => deal.id);
        if (currencyChanged && targetCurrency) {
          for (const deal of batch) {
            const rescaled = rescaleDealValueCents(
              deal.valueCents,
              deal.currency,
              targetCurrency,
            );
            await tx.deal.updateMany({
              where: { tenantId, id: deal.id },
              data: {
                ...dataWithoutCurrency,
                currency: targetCurrency,
                valueCents: rescaled,
              },
            });
            updatedCount += 1;
          }
        } else {
          const result = await tx.deal.updateMany({
            where: { tenantId, id: { in: batchIds } },
            data,
          });
          updatedCount += result.count;
        }

        const after = await tx.deal.findMany({
          where: { tenantId, id: { in: batchIds } },
          include: RELATIONS_INCLUDE,
        });
        const afterById = new Map(after.map((deal) => [deal.id, deal]));
        await this.history.recordUpdates(
          tx,
          tenantId,
          'DEAL',
          batch.flatMap((deal) => {
            const updated = afterById.get(deal.id);
            return updated
              ? [{ entityId: deal.id, before: deal, after: updated }]
              : [];
          }),
          DEAL_HISTORY_FIELDS,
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
        const rows: { id: string }[] = await tx.deal.findMany({
          where: lastId
            ? { AND: [where, { id: { gt: lastId } }] }
            : where,
          select: { id: true },
          orderBy: { id: 'asc' },
          take: MASS_UPDATE_BATCH_SIZE,
        });
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        const deletedIds = rows.map((deal) => deal.id);
        const result = await tx.deal.deleteMany({
          where: { tenantId, id: { in: deletedIds } },
        });
        deletedCount += result.count;
        await tx.note.deleteMany({
          where: { tenantId, entityType: 'DEAL', entityId: { in: deletedIds } },
        });
        await tx.document.deleteMany({
          where: { tenantId, entityType: 'DEAL', entityId: { in: deletedIds } },
        });
        await this.history.recordDeletes(tx, tenantId, 'DEAL', deletedIds, {
          isBulk: true,
        });
        if (rows.length < MASS_UPDATE_BATCH_SIZE) break;
      }
      return { deletedCount };
    }, { timeout: 30_000 });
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
    const amountFilters: Prisma.DealWhereInput[] = [];
    const buildValueBound = (
      bound: 'gte' | 'lte',
      amount: number,
    ): Prisma.DealWhereInput => {
      const zeroDecimalList = Array.from(ZERO_DECIMAL_CURRENCIES);
      return {
        OR: [
          {
            currency: { in: zeroDecimalList, mode: 'insensitive' },
            valueCents: { [bound]: BigInt(Math.round(amount)) },
          },
          {
            currency: { notIn: zeroDecimalList, mode: 'insensitive' },
            valueCents: { [bound]: BigInt(Math.round(amount * 100)) },
          },
        ],
      };
    };
    if (filters.minValue !== undefined) {
      amountFilters.push(buildValueBound('gte', filters.minValue));
    }
    if (filters.maxValue !== undefined) {
      amountFilters.push(buildValueBound('lte', filters.maxValue));
    }
    if (amountFilters.length > 0) {
      where.AND = amountFilters;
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
        ? { valueCents: BigInt(input.valueCents) }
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

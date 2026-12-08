import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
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
  company: { select: { id: true, name: true } },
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
  constructor(private readonly tenantDb: TenantDbService) {}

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
        if (data.companyId) {
          await this.ensureCompanyInTenant(tx, tenantId, data.companyId);
        }
        if (data.contactId) {
          await this.ensureContactInTenant(tx, tenantId, data.contactId);
        }

        return tx.deal.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            title: data.title,
          },
          include: RELATIONS_INCLUDE,
        });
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
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Deal not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.companyId) {
          await this.ensureCompanyInTenant(tx, tenantId, data.companyId);
        }
        if (data.contactId) {
          await this.ensureContactInTenant(tx, tenantId, data.contactId);
        }

        return tx.deal.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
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
      const result = await tx.deal.updateMany({ where, data });
      return { updatedCount: result.count };
    });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.deal.deleteMany({ where });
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
      });
    });
  }

  private async ensureOwnerInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    ownerId: string,
  ): Promise<void> {
    const member = await tx.tenantMember.findFirst({
      where: { tenantId, userId: ownerId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Deal owner not found in this workspace');
    }
  }

  private async ensureCompanyInTenant(
    tx: TenantTransactionClient,
    tenantId: string,
    companyId: string,
  ): Promise<void> {
    const company = await tx.company.findFirst({
      where: { id: companyId, tenantId },
      select: { id: true },
    });
    if (!company) {
      throw new NotFoundException('Company not found in this workspace');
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
          company: {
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
    if (filters.companyId) {
      where.companyId = filters.companyId;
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
      ...(input.companyId !== undefined ? { companyId: input.companyId } : {}),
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

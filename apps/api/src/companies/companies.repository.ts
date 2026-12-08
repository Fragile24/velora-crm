import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  CreateCompanyDto,
  UpdateCompanyDto,
} from './dto/create-company.dto.js';
import type { ResolvedBulkTarget } from './dto/company-bulk.dto.js';
import type {
  CompanyFilterParams,
  CompanyListQuery,
} from './dto/company-query.dto.js';
import type { CompanySortField } from './companies.constants.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  _count: { select: { contacts: true, deals: true } },
} as const;

@Injectable()
export class CompaniesRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findManyPaginated(query: CompanyListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.company.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.company.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.company.findFirst({
        where: { id, tenantId },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(data: CreateCompanyDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }

        return tx.company.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            name: data.name,
          },
          include: RELATIONS_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A company with that domain already exists in this workspace',
      });
    }
  }

  async update(id: string, data: UpdateCompanyDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.company.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Company not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }

        return tx.company.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A company with that domain already exists in this workspace',
        notFound: 'Company not found',
      });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.company.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Company not found');
      }
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.CompanyUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.company.updateMany({ where, data });
      return { updatedCount: result.count };
    });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.company.deleteMany({ where });
      return { deletedCount: result.count };
    });
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: CompanySortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.company.findMany({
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
      throw new NotFoundException('Company owner not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.CompanyWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: CompanyFilterParams,
  ): Prisma.CompanyWhereInput {
    const where: Prisma.CompanyWhereInput = { tenantId };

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
    sortBy: CompanySortField,
    sortOrder: SortOrder,
  ): Prisma.CompanyOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateCompanyDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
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

import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { CreateLeadDto, UpdateLeadDto } from './dto/create-lead.dto.js';
import type { ResolvedBulkTarget } from './dto/lead-bulk.dto.js';
import type { LeadFilterParams, LeadListQuery } from './dto/lead-query.dto.js';
import type { LeadSortField } from './leads.constants.js';

const OWNER_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
} as const;

@Injectable()
export class LeadsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findManyPaginated(query: LeadListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.lead.findMany({
          where,
          include: OWNER_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.lead.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.lead.findFirst({
        where: { id, tenantId },
        include: OWNER_INCLUDE,
      }),
    );
  }

  async create(data: CreateLeadDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }

        return tx.lead.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            lastName: data.lastName,
            company: data.company,
          },
          include: OWNER_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(id: string, data: UpdateLeadDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.lead.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Lead not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }

        return tx.lead.update({
          where: { id },
          data: this.mapWriteData(data),
          include: OWNER_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: 'Lead not found' });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.lead.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Lead not found');
      }
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.LeadUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.lead.updateMany({ where, data });
      return { updatedCount: result.count };
    });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.lead.deleteMany({ where });
      return { deletedCount: result.count };
    });
  }

  findForMassEmailAndRecordLog(
    target: ResolvedBulkTarget,
    subject: string,
    body: string,
    sentById?: string,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const candidates = await tx.lead.findMany({
        where,
        select: {
          id: true,
          email: true,
          emailOptOut: true,
        },
      });

      const deliverableIds: string[] = [];
      let skippedOptOutCount = 0;
      let skippedNoEmailCount = 0;

      for (const lead of candidates) {
        if (lead.emailOptOut) {
          skippedOptOutCount += 1;
        } else if (!lead.email) {
          skippedNoEmailCount += 1;
        } else {
          deliverableIds.push(lead.id);
        }
      }

      const log = await tx.massEmailLog.create({
        data: {
          tenantId,
          entityType: 'LEAD',
          subject,
          body,
          recipientCount: deliverableIds.length,
          skippedOptOutCount,
          skippedNoEmailCount,
          recipientIds: deliverableIds,
          sentById: sentById ?? null,
        },
      });

      return log;
    });
  }

  findForExport(
    target: ResolvedBulkTarget,
    sortBy: LeadSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.lead.findMany({
        where,
        include: OWNER_INCLUDE,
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
      throw new NotFoundException('Lead owner not found in this workspace');
    }
  }

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.LeadWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: LeadFilterParams,
  ): Prisma.LeadWhereInput {
    const where: Prisma.LeadWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { company: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (filters.leadStatus?.length) {
      where.leadStatus = { in: filters.leadStatus };
    }
    if (filters.leadSource?.length) {
      where.leadSource = { in: filters.leadSource };
    }
    if (filters.rating?.length) {
      where.rating = { in: filters.rating };
    }
    if (filters.industry) {
      where.industry = { contains: filters.industry, mode: 'insensitive' };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.country) {
      where.country = { contains: filters.country, mode: 'insensitive' };
    }
    if (filters.city) {
      where.city = { contains: filters.city, mode: 'insensitive' };
    }
    if (filters.emailOptOut !== undefined) {
      where.emailOptOut = filters.emailOptOut;
    }
    if (filters.minRevenue !== undefined || filters.maxRevenue !== undefined) {
      where.annualRevenue = {
        ...(filters.minRevenue !== undefined ? { gte: filters.minRevenue } : {}),
        ...(filters.maxRevenue !== undefined ? { lte: filters.maxRevenue } : {}),
      };
    }

    return where;
  }

  private buildOrderBy(
    sortBy: LeadSortField,
    sortOrder: SortOrder,
  ): Prisma.LeadOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateLeadDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.company !== undefined ? { company: input.company } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.secondaryEmail !== undefined
        ? { secondaryEmail: input.secondaryEmail }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
      ...(input.fax !== undefined ? { fax: input.fax } : {}),
      ...(input.website !== undefined ? { website: input.website } : {}),
      ...(input.leadSource !== undefined
        ? { leadSource: input.leadSource }
        : {}),
      ...(input.leadStatus !== undefined
        ? { leadStatus: input.leadStatus }
        : {}),
      ...(input.industry !== undefined ? { industry: input.industry } : {}),
      ...(input.noOfEmployees !== undefined
        ? { noOfEmployees: input.noOfEmployees }
        : {}),
      ...(input.annualRevenue !== undefined
        ? { annualRevenue: input.annualRevenue }
        : {}),
      ...(input.rating !== undefined ? { rating: input.rating } : {}),
      ...(input.emailOptOut !== undefined
        ? { emailOptOut: input.emailOptOut }
        : {}),
      ...(input.skypeId !== undefined ? { skypeId: input.skypeId } : {}),
      ...(input.twitter !== undefined ? { twitter: input.twitter } : {}),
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

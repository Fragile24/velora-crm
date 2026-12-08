import { Injectable, NotFoundException } from '@nestjs/common';
import type { SortOrder } from '../common/pagination/pagination.util.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  CreateContactDto,
  UpdateContactDto,
} from './dto/create-contact.dto.js';
import type { ResolvedBulkTarget } from './dto/contact-bulk.dto.js';
import type {
  ContactFilterParams,
  ContactListQuery,
} from './dto/contact-query.dto.js';
import type { ContactSortField } from './contacts.constants.js';

const RELATIONS_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  company: { select: { id: true, name: true } },
} as const;

@Injectable()
export class ContactsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findManyPaginated(query: ContactListQuery) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildWhereClause(tenantId, query);
      const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

      const [items, total] = await Promise.all([
        tx.contact.findMany({
          where,
          include: RELATIONS_INCLUDE,
          orderBy,
          skip: query.skip,
          take: query.take,
        }),
        tx.contact.count({ where }),
      ]);

      return { items, total };
    });
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.contact.findFirst({
        where: { id, tenantId },
        include: RELATIONS_INCLUDE,
      }),
    );
  }

  async create(data: CreateContactDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.companyId) {
          await this.ensureCompanyInTenant(tx, tenantId, data.companyId);
        }

        return tx.contact.create({
          data: {
            tenantId,
            ...this.mapWriteData(data),
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
          },
          include: RELATIONS_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A contact with that email already exists in this workspace',
      });
    }
  }

  async update(id: string, data: UpdateContactDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.contact.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Contact not found');
        }

        if (data.ownerId) {
          await this.ensureOwnerInTenant(tx, tenantId, data.ownerId);
        }
        if (data.companyId) {
          await this.ensureCompanyInTenant(tx, tenantId, data.companyId);
        }

        return tx.contact.update({
          where: { id },
          data: this.mapWriteData(data),
          include: RELATIONS_INCLUDE,
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A contact with that email already exists in this workspace',
        notFound: 'Contact not found',
      });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const result = await tx.contact.deleteMany({
        where: { id, tenantId },
      });
      if (result.count === 0) {
        throw new NotFoundException('Contact not found');
      }
      return { id, deleted: true };
    });
  }

  massUpdate(
    target: ResolvedBulkTarget,
    data: Prisma.ContactUncheckedUpdateManyInput,
    ownerIdToVerify?: string | null,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      if (ownerIdToVerify) {
        await this.ensureOwnerInTenant(tx, tenantId, ownerIdToVerify);
      }
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.contact.updateMany({ where, data });
      return { updatedCount: result.count };
    });
  }

  massDelete(target: ResolvedBulkTarget) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const result = await tx.contact.deleteMany({ where });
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
      const candidates = await tx.contact.findMany({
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

      for (const contact of candidates) {
        if (contact.emailOptOut) {
          skippedOptOutCount += 1;
        } else if (!contact.email) {
          skippedNoEmailCount += 1;
        } else {
          deliverableIds.push(contact.id);
        }
      }

      const log = await tx.massEmailLog.create({
        data: {
          tenantId,
          entityType: 'CONTACT',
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
    sortBy: ContactSortField,
    sortOrder: SortOrder,
  ) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where = this.buildBulkWhereClause(tenantId, target);
      const orderBy = this.buildOrderBy(sortBy, sortOrder);
      return tx.contact.findMany({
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
      throw new NotFoundException('Contact owner not found in this workspace');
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

  private buildBulkWhereClause(
    tenantId: string,
    target: ResolvedBulkTarget,
  ): Prisma.ContactWhereInput {
    if (target.ids) {
      return { tenantId, id: { in: target.ids } };
    }
    return this.buildWhereClause(tenantId, target.filters ?? {});
  }

  private buildWhereClause(
    tenantId: string,
    filters: ContactFilterParams,
  ): Prisma.ContactWhereInput {
    const where: Prisma.ContactWhereInput = { tenantId };

    if (filters.search) {
      const q = filters.search;
      where.OR = [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { secondaryEmail: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
        { department: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        {
          company: {
            is: { name: { contains: q, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (filters.status?.length) {
      where.status = { in: filters.status };
    }
    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }
    if (filters.department) {
      where.department = {
        contains: filters.department,
        mode: 'insensitive',
      };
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

    return where;
  }

  private buildOrderBy(
    sortBy: ContactSortField,
    sortOrder: SortOrder,
  ): Prisma.ContactOrderByWithRelationInput[] {
    return [{ [sortBy]: sortOrder }, { id: 'asc' }];
  }

  private mapWriteData(input: Partial<CreateContactDto>) {
    return {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.companyId !== undefined ? { companyId: input.companyId } : {}),
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.secondaryEmail !== undefined
        ? { secondaryEmail: input.secondaryEmail }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
      ...(input.fax !== undefined ? { fax: input.fax } : {}),
      ...(input.website !== undefined ? { website: input.website } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.department !== undefined
        ? { department: input.department }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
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

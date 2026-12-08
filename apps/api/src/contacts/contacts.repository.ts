import { Injectable, NotFoundException } from '@nestjs/common';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { CreateContactDto } from './dto/create-contact.dto.js';
import type { UpdateContactDto } from './dto/update-contact.dto.js';

const COMPANY_SELECT = { select: { id: true, name: true } } as const;

@Injectable()
export class ContactsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findAll() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.contact.findMany({
        where: { tenantId },
        include: { company: COMPANY_SELECT },
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.contact.findFirst({
        where: { id, tenantId },
        include: { company: COMPANY_SELECT },
      }),
    );
  }

  async create(input: CreateContactDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (input.companyId) {
          const company = await tx.company.findFirst({
            where: { id: input.companyId, tenantId },
            select: { id: true },
          });
          if (!company) {
            throw new NotFoundException('Company not found in this workspace');
          }
        }

        return tx.contact.create({
          data: {
            tenantId,
            firstName: input.firstName,
            lastName: input.lastName,
            email: input.email,
            phone: input.phone,
            title: input.title,
            status: input.status,
            companyId: input.companyId,
          },
          include: { company: COMPANY_SELECT },
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A contact with that email already exists in this workspace',
      });
    }
  }

  async update(id: string, input: UpdateContactDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.contact.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Contact not found');
        }

        if (input.companyId) {
          const company = await tx.company.findFirst({
            where: { id: input.companyId, tenantId },
            select: { id: true },
          });
          if (!company) {
            throw new NotFoundException('Company not found in this workspace');
          }
        }

        return tx.contact.update({
          where: { id },
          data: input,
          include: { company: COMPANY_SELECT },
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
      const deleted = await tx.contact.deleteMany({
        where: { id, tenantId },
      });
      if (deleted.count === 0) {
        throw new NotFoundException('Contact not found');
      }
      return { id, deleted: true };
    });
  }
}

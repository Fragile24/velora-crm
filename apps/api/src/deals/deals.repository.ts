import { Injectable, NotFoundException } from '@nestjs/common';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { CreateDealDto } from './dto/create-deal.dto.js';
import type { UpdateDealDto } from './dto/update-deal.dto.js';

@Injectable()
export class DealsRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findAll() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.deal.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.deal.findFirst({
        where: { id, tenantId },
      }),
    );
  }

  async create(input: CreateDealDto) {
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
        if (input.contactId) {
          const contact = await tx.contact.findFirst({
            where: { id: input.contactId, tenantId },
            select: { id: true },
          });
          if (!contact) {
            throw new NotFoundException('Contact not found in this workspace');
          }
        }

        return tx.deal.create({
          data: {
            tenantId,
            title: input.title,
            valueCents: input.valueCents ?? 0,
            currency: input.currency ?? 'USD',
            stage: input.stage,
            expectedCloseAt: input.expectedCloseAt
              ? new Date(input.expectedCloseAt)
              : undefined,
            companyId: input.companyId,
            contactId: input.contactId,
          },
        });
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(id: string, input: UpdateDealDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.deal.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Deal not found');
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
        if (input.contactId) {
          const contact = await tx.contact.findFirst({
            where: { id: input.contactId, tenantId },
            select: { id: true },
          });
          if (!contact) {
            throw new NotFoundException('Contact not found in this workspace');
          }
        }

        return tx.deal.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.valueCents !== undefined
              ? { valueCents: input.valueCents }
              : {}),
            ...(input.currency !== undefined
              ? { currency: input.currency }
              : {}),
            ...(input.stage !== undefined ? { stage: input.stage } : {}),
            ...(input.expectedCloseAt !== undefined
              ? {
                  expectedCloseAt: input.expectedCloseAt
                    ? new Date(input.expectedCloseAt)
                    : null,
                }
              : {}),
            ...(input.companyId !== undefined
              ? { companyId: input.companyId }
              : {}),
            ...(input.contactId !== undefined
              ? { contactId: input.contactId }
              : {}),
          },
        });
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: 'Deal not found' });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const deleted = await tx.deal.deleteMany({
        where: { id, tenantId },
      });
      if (deleted.count === 0) {
        throw new NotFoundException('Deal not found');
      }
      return { id, deleted: true };
    });
  }
}

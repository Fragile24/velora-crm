import { Injectable, NotFoundException } from '@nestjs/common';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { CreateActivityDto } from './dto/create-activity.dto.js';
import type { UpdateActivityDto } from './dto/update-activity.dto.js';

@Injectable()
export class ActivitiesRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findAll() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.activity.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  async create(input: CreateActivityDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (input.contactId) {
          const contact = await tx.contact.findFirst({
            where: { id: input.contactId, tenantId },
            select: { id: true },
          });
          if (!contact) {
            throw new NotFoundException('Contact not found in this workspace');
          }
        }
        if (input.dealId) {
          const deal = await tx.deal.findFirst({
            where: { id: input.dealId, tenantId },
            select: { id: true },
          });
          if (!deal) {
            throw new NotFoundException('Deal not found in this workspace');
          }
        }

        return tx.activity.create({
          data: {
            tenantId,
            type: input.type,
            subject: input.subject,
            body: input.body,
            dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
            contactId: input.contactId,
            dealId: input.dealId,
          },
        });
      });
    } catch (error) {
      rethrowPrismaError(error);
    }
  }

  async update(id: string, input: UpdateActivityDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.activity.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Activity not found');
        }

        return tx.activity.update({
          where: { id },
          data: {
            ...(input.type !== undefined ? { type: input.type } : {}),
            ...(input.subject !== undefined ? { subject: input.subject } : {}),
            ...(input.body !== undefined ? { body: input.body } : {}),
            ...(input.dueAt !== undefined
              ? { dueAt: input.dueAt ? new Date(input.dueAt) : null }
              : {}),
            ...(input.completedAt !== undefined
              ? {
                  completedAt: input.completedAt
                    ? new Date(input.completedAt)
                    : null,
                }
              : {}),
          },
        });
      });
    } catch (error) {
      rethrowPrismaError(error, { notFound: 'Activity not found' });
    }
  }

  remove(id: string) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const deleted = await tx.activity.deleteMany({
        where: { id, tenantId },
      });
      if (deleted.count === 0) {
        throw new NotFoundException('Activity not found');
      }
      return { id, deleted: true };
    });
  }
}

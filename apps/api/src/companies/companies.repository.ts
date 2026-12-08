import { Injectable, NotFoundException } from '@nestjs/common';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { CreateCompanyDto } from './dto/create-company.dto.js';
import type { UpdateCompanyDto } from './dto/update-company.dto.js';

@Injectable()
export class CompaniesRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  findAll() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.company.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  findById(id: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.company.findFirst({
        where: { id, tenantId },
      }),
    );
  }

  async create(input: CreateCompanyDto) {
    try {
      return await this.tenantDb.withTenant((tx, tenantId) =>
        tx.company.create({
          data: {
            tenantId,
            name: input.name,
            domain: input.domain,
            industry: input.industry,
            website: input.website,
          },
        }),
      );
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A company with that domain already exists in this workspace',
      });
    }
  }

  async update(id: string, input: UpdateCompanyDto) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const existing = await tx.company.findFirst({
          where: { id, tenantId },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Company not found');
        }

        return tx.company.update({
          where: { id },
          data: input,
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
      const deleted = await tx.company.deleteMany({
        where: { id, tenantId },
      });
      if (deleted.count === 0) {
        throw new NotFoundException('Company not found');
      }
      return { id, deleted: true };
    });
  }
}

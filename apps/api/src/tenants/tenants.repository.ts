import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';

@Injectable()
export class TenantsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.tenant.findUnique({ where: { id } });
  }

  async createWithOptionalOwner(input: CreateTenantDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
          data: {
            name: input.name,
            slug: input.slug,
            plan: input.plan,
          },
        });

        if (input.ownerEmail) {
          await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;
          const user = await tx.user.upsert({
            where: { email: input.ownerEmail },
            update: {},
            create: {
              email: input.ownerEmail,
              name: input.ownerName ?? input.ownerEmail.split('@')[0],
            },
          });

          await tx.tenantMember.create({
            data: {
              tenantId: tenant.id,
              userId: user.id,
              role: 'OWNER',
            },
          });
        }

        return tenant;
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: `Tenant slug "${input.slug}" is already taken`,
      });
    }
  }
}

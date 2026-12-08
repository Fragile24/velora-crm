import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import { SYSTEM_ROLE_DEFINITIONS } from '../rbac/permissions.constants.js';
import type { CreateTenantDto } from './dto/create-tenant.dto.js';

@Injectable()
export class TenantsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantDbService,
  ) {}

  findAllActive() {
    return this.prisma.tenant.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'asc' },
    });
  }

  findById(id: string) {
    return this.prisma.tenant.findUnique({ where: { id } });
  }

  findMembersForActiveTenant() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.findMany({
        where: { tenantId },
        include: {
          user: {
            select: { id: true, name: true, email: true, preferredLocale: true },
          },
          organizationRole: {
            select: { id: true, name: true, slug: true, isSystem: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
    );
  }

  async createWithOptionalOwner(input: CreateTenantDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
          data: {
            name: input.name,
            slug: input.slug,
            plan: input.plan,
            defaultLocale: input.defaultLocale ?? 'en',
            timezone: input.timezone ?? 'UTC',
            defaultCurrency: input.defaultCurrency ?? 'USD',
            industry: input.industry ?? null,
            website: input.website ?? null,
          },
        });

        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;

        let ownerRoleId: string | null = null;
        for (const def of SYSTEM_ROLE_DEFINITIONS) {
          const createdRole = await tx.organizationRole.create({
            data: {
              tenantId: tenant.id,
              slug: def.slug,
              name: def.name,
              description: def.description,
              isSystem: true,
              baseRole: def.baseRole,
              permissions: [...def.permissions],
            },
          });
          if (def.baseRole === 'OWNER') {
            ownerRoleId = createdRole.id;
          }
        }

        if (input.ownerEmail) {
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
              status: 'ACTIVE',
              organizationRoleId: ownerRoleId,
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

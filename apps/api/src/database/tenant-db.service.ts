import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import { PrismaService } from './prisma.service.js';

export type TenantTransactionClient = Prisma.TransactionClient;

@Injectable()
export class TenantDbService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  withTenant<T>(
    operation: (tx: TenantTransactionClient, tenantId: string) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T> {
    const { tenantId } = this.tenantContext.getOrThrow();
    return this.withExplicitTenant(tenantId, operation, options);
  }

  withExplicitTenant<T>(
    tenantId: string,
    operation: (tx: TenantTransactionClient, tenantId: string) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      // Transaction-local GUC (`is_local = true`) ensures safe connection pool reuse under RLS.
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
      return operation(tx, tenantId);
    }, options);
  }
}

import { UnauthorizedException } from '@nestjs/common';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import type { PrismaService } from './prisma.service.js';
import { TenantDbService } from './tenant-db.service.js';

describe('TenantDbService', () => {
  it('fails closed when no tenant context is active', () => {
    const prisma = {
      $transaction: vi.fn(),
    } as unknown as PrismaService;
    const tenantContext = new TenantContextService();
    const tenantDb = new TenantDbService(prisma, tenantContext);

    expect(() => tenantDb.withTenant(async () => 'ok')).toThrow(
      UnauthorizedException,
    );
  });

  it('sets transaction-local app.current_tenant_id before running tenant queries', async () => {
    const executeRaw = vi.fn().mockResolvedValue(1);
    const tx = { $executeRaw: executeRaw };
    const transaction = vi.fn(async (cb: (client: typeof tx) => unknown) =>
      cb(tx),
    );
    const prisma = {
      $transaction: transaction,
    } as unknown as PrismaService;

    const tenantContext = new TenantContextService();
    const tenantDb = new TenantDbService(prisma, tenantContext);

    const result = await tenantContext.runWithTenant(
      { tenantId: 'tenant_123', slug: 'acme', name: 'Acme', plan: 'PRO' },
      () =>
        tenantDb.withTenant(async (_client, tenantId) => {
          expect(executeRaw).toHaveBeenCalledTimes(1);
          const [strings, boundTenantId] = executeRaw.mock.calls[0] as [
            TemplateStringsArray,
            string,
          ];
          expect(strings.join('')).toContain(
            "set_config('app.current_tenant_id'",
          );
          expect(boundTenantId).toBe('tenant_123');
          return `scoped:${tenantId}`;
        }),
    );

    expect(result).toBe('scoped:tenant_123');
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});

import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { TenantDbService } from '../database/tenant-db.service.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import { PlanEntitlementsService } from './plan-entitlements.service.js';

function createMockDb(counts: {
  activeMembers?: number;
  pendingInvitations?: number;
  leads?: number;
  contacts?: number;
  accounts?: number;
  deals?: number;
  storageBytes?: number;
  customDashboards?: number;
}) {
  const tx = {
    tenantMember: {
      count: vi.fn().mockResolvedValue(counts.activeMembers ?? 0),
    },
    organizationInvitation: {
      count: vi.fn().mockResolvedValue(counts.pendingInvitations ?? 0),
    },
    lead: { count: vi.fn().mockResolvedValue(counts.leads ?? 0) },
    contact: { count: vi.fn().mockResolvedValue(counts.contacts ?? 0) },
    account: { count: vi.fn().mockResolvedValue(counts.accounts ?? 0) },
    deal: { count: vi.fn().mockResolvedValue(counts.deals ?? 0) },
    document: {
      aggregate: vi.fn().mockResolvedValue({
        _sum: { sizeBytes: counts.storageBytes ?? 0 },
      }),
    },
    analyticsDashboard: {
      count: vi.fn().mockResolvedValue(counts.customDashboards ?? 0),
    },
  };

  const withExplicitTenant = vi.fn(
    async (tenantId: string, cb: (client: typeof tx, id: string) => unknown) =>
      cb(tx, tenantId),
  );

  return {
    tenantDb: { withExplicitTenant } as unknown as TenantDbService,
    withExplicitTenant,
  };
}

describe('PlanEntitlementsService', () => {
  it('enforces the 3-member cap on Starter including pending invitations', async () => {
    const { tenantDb } = createMockDb({
      activeMembers: 2,
      pendingInvitations: 1,
    });
    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    await expect(
      service.assertMemberCapacity(1, { tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertMemberCapacity(1, { tenantId: 't_1', plan: 'PRO' }),
    ).resolves.toBeUndefined();
  });

  it('enforces the 500-record cap on Starter and allows unlimited on Scale', async () => {
    const { tenantDb, withExplicitTenant } = createMockDb({
      leads: 200,
      contacts: 150,
      accounts: 100,
      deals: 50,
    });
    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    await expect(
      service.assertRecordCapacity(1, { tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(ForbiddenException);

    withExplicitTenant.mockClear();
    await expect(
      service.assertRecordCapacity(1, { tenantId: 't_1', plan: 'ENTERPRISE' }),
    ).resolves.toBeUndefined();
    expect(withExplicitTenant).not.toHaveBeenCalled();
  });

  it('enforces storage capacity on Starter', async () => {
    const { tenantDb } = createMockDb({
      storageBytes: 24 * 1024 * 1024,
    });
    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    await expect(
      service.assertStorageCapacity(2 * 1024 * 1024, {
        tenantId: 't_1',
        plan: 'FREE',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertStorageCapacity(2 * 1024 * 1024, {
        tenantId: 't_1',
        plan: 'PRO',
      }),
    ).resolves.toBeUndefined();
  });

  it('enforces custom dashboard cap on Growth and blocks Starter', async () => {
    const { tenantDb } = createMockDb({ customDashboards: 5 });
    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    await expect(
      service.assertCustomDashboardCapacity({ tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertCustomDashboardCapacity({ tenantId: 't_1', plan: 'PRO' }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertCustomDashboardCapacity({
        tenantId: 't_1',
        plan: 'ENTERPRISE',
      }),
    ).resolves.toBeUndefined();
  });

  it('rejects negative, zero, or non-finite quota increments', async () => {
    const { tenantDb } = createMockDb({ leads: 499, storageBytes: 0 });
    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    await expect(
      service.assertRecordCapacity(0, { tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.assertRecordCapacity(-5, { tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.assertStorageCapacity(Number.NaN, {
        tenantId: 't_1',
        plan: 'FREE',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.assertMemberCapacity(-1, { tenantId: 't_1', plan: 'FREE' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('serializes concurrent quota-checked creates so bursts cannot exceed the cap', async () => {
    let leadCount = 499;
    const tx = {
      lead: { count: vi.fn(async () => leadCount) },
      contact: { count: vi.fn(async () => 0) },
      account: { count: vi.fn(async () => 0) },
      deal: { count: vi.fn(async () => 0) },
    };
    const tenantDb = {
      withExplicitTenant: vi.fn(
        async (
          tenantId: string,
          cb: (client: typeof tx, id: string) => unknown,
        ) => cb(tx, tenantId),
      ),
    } as unknown as TenantDbService;

    const context = new TenantContextService();
    const service = new PlanEntitlementsService(tenantDb, context);

    const attempts = Array.from({ length: 5 }, () =>
      service.runWithQuotaLock(
        'records',
        async () => {
          await service.assertRecordCapacity(1, {
            tenantId: 't_1',
            plan: 'FREE',
          });
          await new Promise((resolve) => setTimeout(resolve, 10));
          leadCount += 1;
          return leadCount;
        },
        't_1',
      ),
    );

    const results = await Promise.allSettled(attempts);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(4);
    expect(leadCount).toBe(500);
  });
});

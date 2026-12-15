import {
  BadRequestException,
  type ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PrismaService } from '../database/prisma.service.js';
import type { TenantAwareRequest } from './current-tenant.decorator.js';
import { TenantContextService } from './tenant-context.service.js';
import { TenantGuard } from './tenant.guard.js';

function createHttpContext(
  headers: Record<string, string | undefined>,
): { context: ExecutionContext; request: TenantAwareRequest } {
  const request = { headers } as TenantAwareRequest;
  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('TenantGuard', () => {
  let reflector: Reflector;
  let tenantContext: TenantContextService;
  let findFirstMock: ReturnType<typeof vi.fn>;
  let tenantFindUniqueMock: ReturnType<typeof vi.fn>;
  let transactionMock: ReturnType<typeof vi.fn>;
  let guard: TenantGuard;

  beforeEach(() => {
    reflector = new Reflector();
    tenantContext = new TenantContextService();
    findFirstMock = vi.fn();
    tenantFindUniqueMock = vi.fn();
    transactionMock = vi.fn();
    const prisma = {
      tenant: {
        findFirst: findFirstMock,
        findUnique: tenantFindUniqueMock,
      },
      $transaction: transactionMock,
    } as unknown as PrismaService;
    guard = new TenantGuard(reflector, prisma, tenantContext);
  });

  it('allows @PublicTenant() routes without tenant headers', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const { context } = createHttpContext({});

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it('rejects requests missing tenant headers', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const { context } = createHttpContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects unknown tenants with NotFoundException', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    findFirstMock.mockResolvedValue(null);
    const { context } = createHttpContext({ 'x-tenant-slug': 'ghost' });

    await expect(guard.canActivate(context)).rejects.toThrow(NotFoundException);
  });

  it('rejects suspended tenants with ForbiddenException', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    findFirstMock.mockResolvedValue({
      id: 't_1',
      slug: 'acme',
      name: 'Acme',
      status: 'SUSPENDED',
    });
    const { context } = createHttpContext({ 'x-tenant-slug': 'acme' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('resolves an active tenant into request and AsyncLocalStorage context', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    findFirstMock.mockResolvedValue({
      id: 't_active',
      slug: 'velora',
      name: 'Velora Inc',
      status: 'ACTIVE',
      plan: 'PRO',
    });
    const { context, request } = createHttpContext({
      'x-tenant-slug': 'velora',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.tenant).toEqual({
        tenantId: 't_active',
        slug: 'velora',
        name: 'Velora Inc',
        plan: 'PRO',
      });
      expect(tenantContext.getOrThrow()).toEqual({
        tenantId: 't_active',
        slug: 'velora',
        name: 'Velora Inc',
        plan: 'PRO',
      });
    });
  });

  it('auto-downgrades an expired non-Stripe paid subscription to FREE on entry', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    findFirstMock.mockResolvedValue({
      id: 't_expired',
      slug: 'velora',
      name: 'Velora Inc',
      status: 'ACTIVE',
      plan: 'PRO',
    });
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      billingSubscription: {
        findUnique: vi.fn().mockResolvedValue({
          plan: 'PRO',
          status: 'ACTIVE',
          provider: 'MOMO',
          currentPeriodEnd: new Date(Date.now() - 60_000),
          stripeSubscriptionId: null,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      tenant: { update: vi.fn().mockResolvedValue({ id: 't_expired', plan: 'FREE' }) },
      organizationAuditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    transactionMock.mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );
    tenantFindUniqueMock.mockResolvedValue({ plan: 'FREE' });

    const { context, request } = createHttpContext({
      'x-tenant-slug': 'velora',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(tx.billingSubscription.updateMany).toHaveBeenCalledOnce();
      expect(tx.tenant.update).toHaveBeenCalledWith({
        where: { id: 't_expired' },
        data: { plan: 'FREE' },
      });
      expect(request.tenant?.plan).toBe('FREE');
      expect(tenantContext.getOrThrow().plan).toBe('FREE');
    });
  });

  it('aborts expiry downgrade when a concurrent renewal wins the atomic claim', async () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    findFirstMock.mockResolvedValue({
      id: 't_renewed',
      slug: 'velora',
      name: 'Velora Inc',
      status: 'ACTIVE',
      plan: 'PRO',
    });
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      billingSubscription: {
        findUnique: vi.fn().mockResolvedValue({
          plan: 'PRO',
          status: 'ACTIVE',
          provider: 'MOMO',
          currentPeriodEnd: new Date(Date.now() - 60_000),
          stripeSubscriptionId: null,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      tenant: { update: vi.fn() },
      organizationAuditLog: { create: vi.fn() },
    };
    transactionMock.mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );
    tenantFindUniqueMock.mockResolvedValue({ plan: 'PRO' });

    const { context, request } = createHttpContext({
      'x-tenant-slug': 'velora',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(tx.tenant.update).not.toHaveBeenCalled();
      expect(tx.organizationAuditLog.create).not.toHaveBeenCalled();
      expect(request.tenant?.plan).toBe('PRO');
    });
  });
});

import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { TenantDbService } from '../database/tenant-db.service.js';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import { PERMISSIONS } from './permissions.constants.js';
import { PermissionsGuard, USER_ID_HEADER } from './permissions.guard.js';
import {
  REQUIRED_PERMISSIONS_KEY,
  SKIP_PERMISSIONS_KEY,
} from './require-permissions.decorator.js';

function createHttpContext(
  headers: Record<string, string | undefined>,
  withTenant = true,
): { context: ExecutionContext; request: TenantAwareRequest } {
  const request = {
    headers,
    tenant: withTenant
      ? { tenantId: 't_1', slug: 'velora', name: 'Velora HQ' }
      : undefined,
  } as TenantAwareRequest;

  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let tenantContext: TenantContextService;
  let findUniqueMock: ReturnType<typeof vi.fn>;
  let findManyMock: ReturnType<typeof vi.fn>;
  let guard: PermissionsGuard;

  beforeEach(() => {
    delete process.env.ENFORCE_STRICT_ACTOR;
    reflector = new Reflector();
    tenantContext = new TenantContextService();
    findUniqueMock = vi.fn();
    findManyMock = vi.fn();
    const tenantDb = {
      withTenant: vi.fn(async (op: (tx: unknown, tenantId: string) => unknown) =>
        op(
          {
            tenantMember: {
              findUnique: findUniqueMock,
              findMany: findManyMock,
            },
          },
          't_1',
        ),
      ),
    } as unknown as TenantDbService;
    guard = new PermissionsGuard(reflector, tenantDb, tenantContext);
  });

  function mockMetadata(opts: {
    isPublic?: boolean;
    skip?: boolean;
    required?: string[];
  }) {
    vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === PUBLIC_TENANT_KEY) return opts.isPublic ?? false;
      if (key === SKIP_PERMISSIONS_KEY) return opts.skip ?? false;
      if (key === REQUIRED_PERMISSIONS_KEY) return opts.required ?? [];
      return undefined;
    });
  }

  it('allows @PublicTenant() routes without checking membership', async () => {
    mockMetadata({ isPublic: true });
    const { context } = createHttpContext({}, false);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('allows an active member whose custom role grants the required permission', async () => {
    mockMetadata({ required: [PERMISSIONS.INVITATIONS_CREATE] });
    findUniqueMock.mockResolvedValue({
      id: 'm_1',
      userId: 'u_1',
      role: 'MEMBER',
      status: 'ACTIVE',
      organizationRoleId: 'r_sales',
      user: {
        id: 'u_1',
        name: 'Sofia',
        email: 'sofia@velora.io',
        preferredLocale: 'vi',
      },
      organizationRole: {
        id: 'r_sales',
        name: 'Sales Manager',
        slug: 'sales-manager',
        isSystem: false,
        permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.INVITATIONS_CREATE],
      },
    });

    const { context, request } = createHttpContext({
      [USER_ID_HEADER]: 'u_1',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.actor?.roleName).toBe('Sales Manager');
      expect(request.actor?.permissions).toContain(
        PERMISSIONS.INVITATIONS_CREATE,
      );
    });
  });

  it('denies a VIEWER calling a write/delete endpoint with 403 ForbiddenException', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_DELETE] });
    findUniqueMock.mockResolvedValue({
      id: 'm_viewer',
      userId: 'u_viewer',
      role: 'VIEWER',
      status: 'ACTIVE',
      organizationRoleId: null,
      user: {
        id: 'u_viewer',
        name: 'Liam',
        email: 'liam@velora.io',
        preferredLocale: null,
      },
      organizationRole: null,
    });

    const { context } = createHttpContext({ [USER_ID_HEADER]: 'u_viewer' });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  it('denies suspended members even when their role has the permission', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    findUniqueMock.mockResolvedValue({
      id: 'm_susp',
      userId: 'u_susp',
      role: 'ADMIN',
      status: 'SUSPENDED',
      organizationRoleId: null,
      user: {
        id: 'u_susp',
        name: 'Suspended Admin',
        email: 'susp@velora.io',
        preferredLocale: null,
      },
      organizationRole: null,
    });

    const { context } = createHttpContext({ [USER_ID_HEADER]: 'u_susp' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('denies unknown x-user-id not belonging to the organization', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    findUniqueMock.mockResolvedValue(null);

    const { context } = createHttpContext({ [USER_ID_HEADER]: 'u_outsider' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects missing x-user-id when ENFORCE_STRICT_ACTOR=true', async () => {
    process.env.ENFORCE_STRICT_ACTOR = 'true';
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    const { context } = createHttpContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

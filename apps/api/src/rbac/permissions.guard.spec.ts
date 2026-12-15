import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SESSION_TOKEN_HEADER } from '../auth/auth.constants.js';
import type { SessionService } from '../auth/session.service.js';
import type { TenantDbService } from '../database/tenant-db.service.js';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import { TenantContextService } from '../tenancy/tenant-context.service.js';
import { PERMISSIONS } from './permissions.constants.js';
import { PermissionsGuard } from './permissions.guard.js';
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

function makeMember(overrides: Record<string, unknown> = {}) {
  return {
    id: 'm_1',
    userId: 'u_1',
    role: 'MEMBER',
    status: 'ACTIVE',
    organizationRoleId: 'r_sales',
    user: {
      id: 'u_1',
      name: 'Sofia',
      email: 'sofia@velora.io',
      avatarUrl: null,
      preferredLocale: 'vi',
    },
    organizationRole: {
      id: 'r_sales',
      name: 'Sales Manager',
      slug: 'sales-manager',
      isSystem: false,
      permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.INVITATIONS_CREATE],
    },
    ...overrides,
  };
}

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let tenantContext: TenantContextService;
  let findUniqueMock: ReturnType<typeof vi.fn>;
  let resolveTokenMock: ReturnType<typeof vi.fn>;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    tenantContext = new TenantContextService();
    findUniqueMock = vi.fn();
    resolveTokenMock = vi.fn().mockResolvedValue({
      session: { id: 'session_1', userId: 'u_1' },
      user: {
        id: 'u_1',
        name: 'Sofia',
        email: 'sofia@velora.io',
        avatarUrl: null,
        preferredLocale: 'vi',
      },
    });
    const tenantDb = {
      withTenant: vi.fn(async (op: (tx: unknown, tenantId: string) => unknown) =>
        op(
          {
            tenantMember: {
              findUnique: findUniqueMock,
            },
          },
          't_1',
        ),
      ),
    } as unknown as TenantDbService;
    const sessionService = {
      resolveToken: resolveTokenMock,
    } as unknown as SessionService;
    guard = new PermissionsGuard(
      reflector,
      tenantDb,
      tenantContext,
      sessionService,
    );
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
    expect(resolveTokenMock).not.toHaveBeenCalled();
  });

  it('allows an active member whose custom role grants the required permission', async () => {
    mockMetadata({ required: [PERMISSIONS.INVITATIONS_CREATE] });
    findUniqueMock.mockResolvedValue(makeMember());

    const { context, request } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_1',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.actor?.roleName).toBe('Sales Manager');
      expect(request.actor?.sessionId).toBe('session_1');
      expect(request.actor?.permissions).toContain(
        PERMISSIONS.INVITATIONS_CREATE,
      );
    });
  });

  it('denies a VIEWER calling a write/delete endpoint with 403 ForbiddenException', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_DELETE] });
    findUniqueMock.mockResolvedValue(
      makeMember({
        id: 'm_viewer',
        userId: 'u_viewer',
        role: 'VIEWER',
        organizationRoleId: null,
        user: {
          id: 'u_viewer',
          name: 'Liam',
          email: 'liam@velora.io',
          avatarUrl: null,
          preferredLocale: null,
        },
        organizationRole: null,
      }),
    );
    resolveTokenMock.mockResolvedValue({
      session: { id: 'session_2', userId: 'u_viewer' },
      user: {
        id: 'u_viewer',
        name: 'Liam',
        email: 'liam@velora.io',
        avatarUrl: null,
        preferredLocale: null,
      },
    });

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_viewer',
    });

    await tenantContext.runWithScope(async () => {
      await expect(guard.canActivate(context)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  it('denies suspended members even when their role has the permission', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    findUniqueMock.mockResolvedValue(
      makeMember({
        id: 'm_susp',
        userId: 'u_susp',
        role: 'ADMIN',
        status: 'SUSPENDED',
        organizationRoleId: null,
        user: {
          id: 'u_susp',
          name: 'Suspended Admin',
          email: 'susp@velora.io',
          avatarUrl: null,
          preferredLocale: null,
        },
        organizationRole: null,
      }),
    );

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_susp',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('denies a session user that is not a member of the active workspace', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    findUniqueMock.mockResolvedValue(null);
    resolveTokenMock.mockResolvedValue({
      session: { id: 'session_3', userId: 'u_outsider' },
      user: {
        id: 'u_outsider',
        name: 'Outsider',
        email: 'outsider@example.com',
        avatarUrl: null,
        preferredLocale: null,
      },
    });

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_outsider',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('requires a session token', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    const { context } = createHttpContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(resolveTokenMock).not.toHaveBeenCalled();
  });

  it('rejects a revoked or expired session', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    resolveTokenMock.mockRejectedValue(
      new UnauthorizedException(
        'This account was signed in on another device. Sign in again to continue.',
      ),
    );

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_revoked',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('keeps customPermissions=[] empty instead of falling back to base role defaults', async () => {
    mockMetadata({ required: [PERMISSIONS.LEADS_READ] });
    findUniqueMock.mockResolvedValue(
      makeMember({
        id: 'm_empty',
        userId: 'u_empty',
        role: 'MEMBER',
        status: 'ACTIVE',
        organizationRoleId: 'r_empty',
        organizationRole: {
          id: 'r_empty',
          name: 'Restricted',
          slug: 'restricted',
          isSystem: false,
          permissions: [],
        },
      }),
    );

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_empty',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('fails closed when protected route has no @RequirePermissions metadata', async () => {
    mockMetadata({ required: undefined });
    findUniqueMock.mockResolvedValue(
      makeMember({
        role: 'OWNER',
        organizationRole: {
          id: 'r_owner',
          name: 'Owner',
          slug: 'owner',
          isSystem: true,
          permissions: [PERMISSIONS.LEADS_READ],
        },
      }),
    );

    const { context } = createHttpContext({
      [SESSION_TOKEN_HEADER]: 'token_owner',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});

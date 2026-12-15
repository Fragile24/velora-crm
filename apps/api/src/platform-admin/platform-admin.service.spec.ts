import { BadRequestException, ConflictException } from '@nestjs/common';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import type { SessionService } from '../auth/session.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { TenantDbService } from '../database/tenant-db.service.js';
import {
  inspectTenantDiagnostics,
  runTenantRepairAction,
} from './platform-admin.diagnostics.js';
import { PlatformAdminService } from './platform-admin.service.js';
import { PlatformAdminUsersService } from './platform-admin-users.service.js';

const ADMIN_USER: AuthUserDto = {
  id: 'admin_1',
  name: 'Founder',
  email: 'founder@velora.io',
  avatarUrl: null,
  preferredLocale: 'en',
  onboardingCompletedAt: new Date(),
  isPlatformAdmin: true,
};

describe('PlatformAdmin diagnostics & repairs', () => {
  it('detects missing system roles, unlinked members, plan mismatch, stuck onboarding, orphans, expired invites and stale payments', async () => {
    const tx = {
      organizationRole: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'r_owner', slug: 'owner', isSystem: true, baseRole: 'OWNER' },
        ]),
      },
      tenantMember: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'm1',
            userId: 'u1',
            role: 'ADMIN',
            status: 'ACTIVE',
            organizationRoleId: null,
            user: { onboardingCompletedAt: null },
          },
        ]),
      },
      billingSubscription: {
        findUnique: vi.fn().mockResolvedValue({
          plan: 'FREE',
          status: 'CANCELED',
          currentPeriodEnd: null,
          stripeSubscriptionId: null,
        }),
      },
      organizationInvitation: { count: vi.fn().mockResolvedValue(2) },
      billingPayment: { count: vi.fn().mockResolvedValue(1) },
      lead: { count: vi.fn().mockResolvedValue(3) },
      contact: { count: vi.fn().mockResolvedValue(0) },
      account: { count: vi.fn().mockResolvedValue(1) },
      deal: { count: vi.fn().mockResolvedValue(0) },
      activity: { count: vi.fn().mockResolvedValue(0) },
      campaign: { count: vi.fn().mockResolvedValue(0) },
    };

    const issues = await inspectTenantDiagnostics(
      tx as never,
      'tenant_1',
      'PRO',
    );
    const codes = issues.map((i) => i.code);

    expect(codes).toContain('missing_system_roles');
    expect(codes).toContain('no_active_owner');
    expect(codes).toContain('members_missing_role_link');
    expect(codes).toContain('plan_subscription_mismatch');
    expect(codes).toContain('stuck_onboarding_users');
    expect(codes).toContain('orphaned_record_owners');
    expect(codes).toContain('expired_pending_invitations');
    expect(codes).toContain('stale_bank_payments');
  });

  it('recreates missing system roles and relinks unlinked members', async () => {
    const createdRoles: { slug: string; baseRole: string }[] = [];
    const memberUpdates: unknown[] = [];

    const tx = {
      organizationRole: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'r_owner', slug: 'owner', isSystem: true, baseRole: 'OWNER' },
        ]),
        create: vi.fn(
          async ({ data }: { data: { slug: string; baseRole: string } }) => {
            createdRoles.push({ slug: data.slug, baseRole: data.baseRole });
            return { id: `r_${data.slug}`, ...data };
          },
        ),
      },
      tenantMember: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'm1', role: 'MEMBER', organizationRoleId: null },
        ]),
        update: vi.fn(async (args: unknown) => {
          memberUpdates.push(args);
          return args;
        }),
      },
    };

    const result = await runTenantRepairAction(
      tx as never,
      'tenant_1',
      'repair_system_roles',
      {},
    );

    expect(createdRoles.map((r) => r.slug)).toEqual([
      'admin',
      'member',
      'viewer',
    ]);
    expect(memberUpdates).toHaveLength(1);
    expect(result.fixedCount).toBe(4);
  });
});

describe('PlatformAdminService & PlatformAdminUsersService', () => {
  function createHarness() {
    const auditCreates: unknown[] = [];
    const userUpdateMock = vi.fn().mockResolvedValue({});
    const revokeAllMock = vi.fn().mockResolvedValue({ count: 2 });

    const tx = {
      tenant: {
        update: vi.fn().mockResolvedValue({}),
        findUnique: vi.fn().mockResolvedValue({ id: 't1', plan: 'PRO' }),
      },
      billingSubscription: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn().mockResolvedValue({}),
      },
      billingPayment: {
        findFirst: vi.fn(),
        update: vi.fn().mockResolvedValue({}),
      },
      organizationRole: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'role_member',
          baseRole: 'MEMBER',
        }),
        create: vi.fn(),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'u_new', name: 'New User' }),
        update: vi.fn().mockResolvedValue({}),
      },
      tenantMember: {
        findFirst: vi.fn(),
        count: vi.fn().mockResolvedValue(0),
        upsert: vi.fn().mockResolvedValue({ id: 'tm_1' }),
        delete: vi.fn().mockResolvedValue({}),
      },
      organizationInvitation: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      organizationAuditLog: {
        create: vi.fn(async (args: unknown) => {
          auditCreates.push(args);
          return args;
        }),
      },
    };

    const prisma = {
      tenant: {
        findUnique: vi.fn().mockResolvedValue({
          id: 't1',
          name: 'Acme',
          slug: 'acme',
          plan: 'FREE',
          status: 'ACTIVE',
        }),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'u1' }),
        update: userUpdateMock,
      },
    } as unknown as PrismaService;

    const tenantDb = {
      withExplicitTenant: vi.fn(
        async (
          tenantId: string,
          op: (client: typeof tx, id: string) => unknown,
        ) => op(tx, tenantId),
      ),
    } as unknown as TenantDbService;

    const sessionService = {
      revokeAllForUser: revokeAllMock,
    } as unknown as SessionService;

    const service = new PlatformAdminService(prisma, tenantDb);
    const usersService = new PlatformAdminUsersService(
      prisma,
      tenantDb,
      sessionService,
    );
    vi.spyOn(service, 'getTenantDetail').mockResolvedValue({} as never);

    return {
      service,
      usersService,
      tx,
      userUpdateMock,
      revokeAllMock,
      auditCreates,
    };
  }

  it('overrides tenant plan and logs audit trail with reason', async () => {
    const { service, tx, auditCreates } = createHarness();

    await service.overrideTenantPlan(
      't1',
      { plan: 'ENTERPRISE', interval: 'YEARLY', reason: 'Support comp' },
      ADMIN_USER,
    );

    expect(tx.tenant.update).toHaveBeenCalledWith({
      where: { id: 't1' },
      data: { plan: 'ENTERPRISE' },
    });
    expect(tx.billingSubscription.upsert).toHaveBeenCalledOnce();
    expect(auditCreates).toHaveLength(1);
  });

  it('refuses to resolve an already-PAID payment', async () => {
    const { service, tx } = createHarness();
    tx.billingPayment.findFirst.mockResolvedValue({
      id: 'pay_1',
      tenantId: 't1',
      status: 'PAID',
      plan: 'PRO',
      interval: 'MONTHLY',
    });

    await expect(
      service.resolveTenantPayment(
        't1',
        'pay_1',
        { status: 'CANCELLED' },
        ADMIN_USER,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('adds a new user directly as an active member with hashed password and onboarding completed', async () => {
    const { usersService, tx, auditCreates } = createHarness();

    await usersService.addTenantMember(
      't1',
      {
        email: 'rescue@acme.com',
        name: 'Rescue Admin',
        role: 'ADMIN',
        password: 'TempPassword123!',
        markOnboarded: true,
        reason: 'Customer locked out',
      },
      ADMIN_USER,
    );

    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'rescue@acme.com',
          name: 'Rescue Admin',
          passwordHash: expect.any(String),
          onboardingCompletedAt: expect.any(Date),
        }),
      }),
    );
    expect(tx.tenantMember.upsert).toHaveBeenCalledOnce();
    expect(auditCreates).toHaveLength(1);
  });

  it('prevents removing the last active OWNER of a workspace', async () => {
    const { usersService, tx } = createHarness();
    tx.tenantMember.findFirst.mockResolvedValue({
      id: 'tm_owner',
      role: 'OWNER',
      status: 'ACTIVE',
      user: { name: 'Sole Owner', email: 'owner@acme.com' },
    });
    tx.tenantMember.count.mockResolvedValue(0);

    await expect(
      usersService.removeTenantMember('t1', 'tm_owner', ADMIN_USER),
    ).rejects.toThrow(BadRequestException);
  });

  it('resets a user password and revokes active sessions', async () => {
    const { usersService, userUpdateMock, revokeAllMock } = createHarness();

    const result = await usersService.resetUserPassword('u1', {
      newPassword: 'NewStrongPassword1!',
      revokeSessions: true,
    });

    expect(userUpdateMock).toHaveBeenCalledOnce();
    expect(revokeAllMock).toHaveBeenCalledWith('u1', 'PASSWORD_RESET_BY_ADMIN');
    expect(result).toEqual({ updated: true, sessionsRevoked: 2 });
  });
});

import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { OrganizationMembersService } from './organization-members.service.js';
import type { OrganizationRepository } from './organization.repository.js';

const OWNER_ACTOR: ActiveActor = {
  userId: 'u_owner',
  memberId: 'm_owner',
  email: 'maya@velora.io',
  name: 'Maya Lin',
  avatarUrl: null,
  preferredLocale: null,
  baseRole: 'OWNER',
  status: 'ACTIVE',
  organizationRoleId: 'r_owner',
  roleName: 'Owner',
  roleSlug: 'owner',
  isSystemRole: true,
  permissions: [],
};

const ADMIN_ACTOR: ActiveActor = {
  ...OWNER_ACTOR,
  userId: 'u_admin',
  memberId: 'm_admin',
  email: 'daniel@velora.io',
  baseRole: 'ADMIN',
  roleName: 'Admin',
  roleSlug: 'admin',
};

describe('OrganizationMembersService', () => {
  let repo: {
    ensureSystemRoles: ReturnType<typeof vi.fn>;
    findMemberById: ReturnType<typeof vi.fn>;
    findRoleById: ReturnType<typeof vi.fn>;
    findRoleBySlug: ReturnType<typeof vi.fn>;
    createMemberAccount: ReturnType<typeof vi.fn>;
    countActiveOwners: ReturnType<typeof vi.fn>;
    updateMember: ReturnType<typeof vi.fn>;
    removeMember: ReturnType<typeof vi.fn>;
    transferOwnership: ReturnType<typeof vi.fn>;
  };
  let service: OrganizationMembersService;

  beforeEach(() => {
    repo = {
      ensureSystemRoles: vi.fn().mockResolvedValue(undefined),
      findMemberById: vi.fn(),
      findRoleById: vi.fn(),
      findRoleBySlug: vi.fn().mockResolvedValue({
        id: 'r_admin',
        name: 'Admin',
        slug: 'admin',
        baseRole: 'ADMIN',
      }),
      createMemberAccount: vi.fn(),
      countActiveOwners: vi.fn().mockResolvedValue(1),
      updateMember: vi.fn(),
      removeMember: vi.fn(),
      transferOwnership: vi.fn(),
    };
    service = new OrganizationMembersService(
      repo as unknown as OrganizationRepository,
    );
  });

  it('validates email and password when creating an account', async () => {
    await expect(
      service.createMemberAccount(
        { name: 'Elena', email: 'not-an-email', password: 'Secret123' },
        OWNER_ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createMemberAccount(
        { name: 'Elena', email: 'elena@northstar.io', password: 'short' },
        OWNER_ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects creating accounts for platform admins and billing reviewers', async () => {
    const previousPlatform = process.env.PLATFORM_ADMIN_EMAILS;
    const previousBilling = process.env.BILLING_ADMIN_EMAILS;
    process.env.PLATFORM_ADMIN_EMAILS = 'ops-platform@velora.io';
    process.env.BILLING_ADMIN_EMAILS = 'ops-billing@velora.io';
    try {
      await expect(
        service.createMemberAccount(
          {
            name: 'Ops Platform',
            email: 'ops-platform@velora.io',
            password: 'Secret123',
          },
          OWNER_ACTOR,
        ),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.createMemberAccount(
          {
            name: 'Ops Billing',
            email: 'ops-billing@velora.io',
            password: 'Secret123',
          },
          OWNER_ACTOR,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(repo.createMemberAccount).not.toHaveBeenCalled();
    } finally {
      if (previousPlatform === undefined) {
        delete process.env.PLATFORM_ADMIN_EMAILS;
      } else {
        process.env.PLATFORM_ADMIN_EMAILS = previousPlatform;
      }
      if (previousBilling === undefined) {
        delete process.env.BILLING_ADMIN_EMAILS;
      } else {
        process.env.BILLING_ADMIN_EMAILS = previousBilling;
      }
    }
  });

  it('prevents Admins from creating Owner accounts', async () => {
    repo.findRoleBySlug.mockResolvedValue({
      id: 'r_owner',
      name: 'Owner',
      slug: 'owner',
      baseRole: 'OWNER',
    });

    await expect(
      service.createMemberAccount(
        {
          name: 'Elena',
          email: 'elena@northstar.io',
          password: 'Secret123',
          role: 'OWNER',
        },
        ADMIN_ACTOR,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates an account with a hashed password and returns membership', async () => {
    repo.findRoleBySlug.mockResolvedValue({
      id: 'r_member',
      name: 'Member',
      slug: 'member',
      baseRole: 'MEMBER',
    });
    repo.createMemberAccount.mockResolvedValue({
      member: {
        id: 'm_elena',
        userId: 'u_elena',
        role: 'MEMBER',
        status: 'ACTIVE',
        organizationRoleId: 'r_member',
        jobTitle: null,
        department: null,
        createdAt: new Date('2026-12-09T00:00:00.000Z'),
        updatedAt: new Date('2026-12-09T00:00:00.000Z'),
        user: {
          id: 'u_elena',
          name: 'Elena Vance',
          email: 'elena@northstar.io',
          preferredLocale: null,
        },
        organizationRole: {
          id: 'r_member',
          name: 'Member',
          slug: 'member',
          isSystem: true,
        },
      },
      accountCreated: true,
    });

    const result = await service.createMemberAccount(
      {
        name: 'Elena Vance',
        email: ' ELENA@NORTHSTAR.IO ',
        password: 'Secret123',
        role: 'MEMBER',
      },
      OWNER_ACTOR,
    );

    const payload = repo.createMemberAccount.mock.calls[0][0];
    expect(payload.email).toBe('elena@northstar.io');
    expect(payload.passwordHash).not.toBe('Secret123');
    expect(payload.passwordHash).toMatch(/^scrypt\$/);
    expect(result.accountCreated).toBe(true);
    expect(result.name).toBe('Elena Vance');
  });

  it('prevents demoting the last active Owner', async () => {
    repo.findMemberById.mockResolvedValue({
      id: 'm_owner',
      userId: 'u_owner',
      role: 'OWNER',
      status: 'ACTIVE',
      organizationRoleId: 'r_owner',
      user: { id: 'u_owner', name: 'Maya', email: 'maya@velora.io' },
      organizationRole: { id: 'r_owner', name: 'Owner', slug: 'owner' },
    });

    await expect(
      service.updateMember('m_owner', { role: 'ADMIN' }, OWNER_ACTOR),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents Admins from removing an Owner', async () => {
    repo.findMemberById.mockResolvedValue({
      id: 'm_owner',
      userId: 'u_owner',
      role: 'OWNER',
      status: 'ACTIVE',
      user: { id: 'u_owner', name: 'Maya', email: 'maya@velora.io' },
      organizationRole: null,
    });

    await expect(service.removeMember('m_owner', ADMIN_ACTOR)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('prevents members from suspending themselves', async () => {
    repo.findMemberById.mockResolvedValue({
      id: 'm_admin',
      userId: 'u_admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      organizationRoleId: 'r_admin',
      user: { id: 'u_admin', name: 'Daniel', email: 'daniel@velora.io' },
      organizationRole: null,
    });

    await expect(
      service.updateMember('m_admin', { status: 'SUSPENDED' }, ADMIN_ACTOR),
    ).rejects.toThrow(BadRequestException);
  });

  it('forbids non-Owners from transferring organization ownership', async () => {
    await expect(
      service.transferOwnership({ targetMemberId: 'm_other' }, ADMIN_ACTOR),
    ).rejects.toThrow(ForbiddenException);
  });
});

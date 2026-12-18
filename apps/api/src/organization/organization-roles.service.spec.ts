import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { OrganizationRolesService } from './organization-roles.service.js';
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
  baseRole: 'ADMIN',
};

describe('OrganizationRolesService', () => {
  let repo: {
    findRoleById: ReturnType<typeof vi.fn>;
    createRole: ReturnType<typeof vi.fn>;
    updateRole: ReturnType<typeof vi.fn>;
    deleteRole: ReturnType<typeof vi.fn>;
    countPendingInvitationsForRole: ReturnType<typeof vi.fn>;
  };
  let service: OrganizationRolesService;

  beforeEach(() => {
    repo = {
      findRoleById: vi.fn(),
      createRole: vi.fn(async (input) => ({
        id: 'r_new',
        ...input,
        isSystem: false,
        _count: { members: 0 },
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      updateRole: vi.fn(),
      deleteRole: vi.fn(),
      countPendingInvitationsForRole: vi.fn().mockResolvedValue(0),
    };
    service = new OrganizationRolesService(
      repo as unknown as OrganizationRepository,
    );
  });

  it('rejects unknown permissions when creating a custom role', async () => {
    await expect(
      service.createRole(
        { name: 'Regional Rep', permissions: ['leads:read', 'bogus:hack'] },
        OWNER_ACTOR,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks non-Owners from creating an Admin-tier custom role', async () => {
    await expect(
      service.createRole(
        {
          name: 'Ops Super',
          baseRole: 'ADMIN',
          permissions: [PERMISSIONS.LEADS_READ],
        },
        ADMIN_ACTOR,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks modifying the Owner system role', async () => {
    repo.findRoleById.mockResolvedValue({
      id: 'r_owner',
      name: 'Owner',
      slug: 'owner',
      isSystem: true,
      baseRole: 'OWNER',
      permissions: [],
      _count: { members: 1 },
    });

    await expect(
      service.updateRole(
        'r_owner',
        { permissions: [PERMISSIONS.LEADS_READ] },
        OWNER_ACTOR,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks deleting a custom role while members are assigned', async () => {
    repo.findRoleById.mockResolvedValue({
      id: 'r_sales',
      name: 'Sales Manager',
      slug: 'sales-manager',
      isSystem: false,
      baseRole: 'MEMBER',
      permissions: [PERMISSIONS.LEADS_READ],
      _count: { members: 2 },
    });

    await expect(service.deleteRole('r_sales', OWNER_ACTOR)).rejects.toThrow(
      ConflictException,
    );
  });

  it('blocks deleting a custom role while pending invitations reference it', async () => {
    repo.findRoleById.mockResolvedValue({
      id: 'r_sales',
      name: 'Sales Manager',
      slug: 'sales-manager',
      isSystem: false,
      baseRole: 'MEMBER',
      permissions: [PERMISSIONS.LEADS_READ],
      _count: { members: 0 },
    });
    repo.countPendingInvitationsForRole.mockResolvedValue(2);

    await expect(service.deleteRole('r_sales', OWNER_ACTOR)).rejects.toThrow(
      ConflictException,
    );
    expect(repo.deleteRole).not.toHaveBeenCalled();
  });

  it('creates a valid custom role with normalized slug', async () => {
    const role = await service.createRole(
      {
        name: 'Sales Manager',
        description: 'Manages pipeline and invites reps',
        permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.INVITATIONS_CREATE],
      },
      OWNER_ACTOR,
    );

    expect(role.slug).toBe('sales-manager');
    expect(role.permissions).toEqual([
      PERMISSIONS.LEADS_READ,
      PERMISSIONS.INVITATIONS_CREATE,
    ]);
  });

  it('blocks non-Owners from deleting ADMIN-tier custom roles and assigning unheld permissions', async () => {
    repo.findRoleById.mockResolvedValue({
      id: 'r_ops_admin',
      name: 'Ops Admin',
      slug: 'ops-admin',
      isSystem: false,
      baseRole: 'ADMIN',
      permissions: [PERMISSIONS.LEADS_READ],
      _count: { members: 0 },
    });

    await expect(
      service.deleteRole('r_ops_admin', ADMIN_ACTOR),
    ).rejects.toThrow(ForbiddenException);

    const limitedAdmin = {
      ...ADMIN_ACTOR,
      permissions: [PERMISSIONS.LEADS_READ],
    };
    await expect(
      service.createRole(
        {
          name: 'Privilege Escalator',
          baseRole: 'MEMBER',
          permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.ROLES_MANAGE],
        },
        limitedAdmin,
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});

import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { OrganizationMembersService } from './organization-members.service.js';
import type { OrganizationRepository } from './organization.repository.js';

const OWNER_ACTOR: ActiveActor = {
  userId: 'u_owner',
  memberId: 'm_owner',
  email: 'maya@velora.io',
  name: 'Maya Lin',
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
    findRoleBySlug: ReturnType<typeof vi.fn>;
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
      findRoleBySlug: vi.fn().mockResolvedValue({
        id: 'r_admin',
        name: 'Admin',
        slug: 'admin',
        baseRole: 'ADMIN',
      }),
      countActiveOwners: vi.fn().mockResolvedValue(1),
      updateMember: vi.fn(),
      removeMember: vi.fn(),
      transferOwnership: vi.fn(),
    };
    service = new OrganizationMembersService(
      repo as unknown as OrganizationRepository,
    );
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

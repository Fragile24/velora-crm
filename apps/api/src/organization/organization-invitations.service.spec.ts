import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
} from '@nestjs/common';
import type { SessionService } from '../auth/session.service.js';
import type { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { OrganizationInvitationsService } from './organization-invitations.service.js';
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

describe('OrganizationInvitationsService', () => {
  let repo: {
    ensureSystemRoles: ReturnType<typeof vi.fn>;
    findMemberByEmail: ReturnType<typeof vi.fn>;
    findActivePendingInvitationByEmail: ReturnType<typeof vi.fn>;
    findRoleBySlug: ReturnType<typeof vi.fn>;
    findRoleById: ReturnType<typeof vi.fn>;
    createInvitation: ReturnType<typeof vi.fn>;
    findInvitationById: ReturnType<typeof vi.fn>;
    findPublicInvitationByToken: ReturnType<typeof vi.fn>;
    updateInvitation: ReturnType<typeof vi.fn>;
    acceptInvitationByToken: ReturnType<typeof vi.fn>;
  };
  let service: OrganizationInvitationsService;

  beforeEach(() => {
    repo = {
      ensureSystemRoles: vi.fn().mockResolvedValue(undefined),
      findMemberByEmail: vi.fn().mockResolvedValue(null),
      findActivePendingInvitationByEmail: vi.fn().mockResolvedValue(null),
      findRoleBySlug: vi.fn().mockResolvedValue({
        id: 'r_member',
        name: 'Member',
        baseRole: 'MEMBER',
      }),
      findRoleById: vi.fn(),
      createInvitation: vi.fn(async (input) => ({
        id: 'inv_1',
        ...input,
        status: 'PENDING',
        acceptedAt: null,
        revokedAt: null,
        createdAt: new Date(),
        organizationRole: { id: 'r_member', name: 'Member' },
        invitedBy: { id: 'u_owner', name: 'Maya Lin', email: 'maya@velora.io' },
        acceptedBy: null,
      })),
      findInvitationById: vi.fn(),
      findPublicInvitationByToken: vi.fn(),
      updateInvitation: vi.fn(),
      acceptInvitationByToken: vi.fn(),
    };
    service = new OrganizationInvitationsService(
      repo as unknown as OrganizationRepository,
    );
  });

  it('rejects invalid email addresses', async () => {
    await expect(
      service.createInvitation({ email: 'not-an-email' }, OWNER_ACTOR),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects inviting an email that is already a member', async () => {
    repo.findMemberByEmail.mockResolvedValue({ id: 'm_existing' });
    await expect(
      service.createInvitation({ email: 'sofia@velora.io' }, OWNER_ACTOR),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents an Admin from inviting another Owner', async () => {
    await expect(
      service.createInvitation(
        { email: 'ceo@acme.io', role: 'OWNER' },
        ADMIN_ACTOR,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates an invitation with a 64-character hex token', async () => {
    const result = await service.createInvitation(
      { email: 'NewHire@Acme.IO', role: 'MEMBER', expiresInDays: 14 },
      OWNER_ACTOR,
    );

    expect(result.email).toBe('newhire@acme.io');
    expect(result.token).toMatch(/^[a-f0-9]{64}$/);
    expect(result.effectiveStatus).toBe('PENDING');
  });

  it('splits created and skipped emails during bulk invite', async () => {
    repo.findMemberByEmail.mockImplementation(async (email: string) =>
      email === 'existing@velora.io' ? { id: 'm_1' } : null,
    );

    const result = await service.bulkCreateInvitations(
      {
        emails: [
          'alice@acme.io',
          'existing@velora.io',
          'bad-email',
          'alice@acme.io',
        ],
        role: 'MEMBER',
      },
      OWNER_ACTOR,
    );

    expect(result.created).toHaveLength(1);
    expect(result.created[0].email).toBe('alice@acme.io');
    expect(result.skipped).toHaveLength(2);
  });

  it('throws GoneException when accepting a revoked or expired invitation', async () => {
    repo.acceptInvitationByToken.mockResolvedValue({
      accepted: false,
      invitation: {
        status: 'REVOKED',
        expiresAt: new Date(Date.now() + 60_000),
        tenant: { status: 'ACTIVE' },
      },
    });

    await expect(
      service.acceptInvitation('tok_revoked', { name: 'Alex' }),
    ).rejects.toThrow(GoneException);
  });

  it('enforces member capacity when resending a revoked or expired invitation', async () => {
    const assertMemberCapacity = vi
      .fn()
      .mockRejectedValue(new ForbiddenException('Seat limit reached'));
    const entitlements = {
      assertMemberCapacity,
    } as unknown as PlanEntitlementsService;
    const gatedService = new OrganizationInvitationsService(
      repo as unknown as OrganizationRepository,
      entitlements,
    );

    repo.findInvitationById.mockResolvedValue({
      id: 'inv_revoked',
      email: 'new@velora.io',
      role: 'MEMBER',
      status: 'REVOKED',
      expiresAt: new Date(Date.now() + 60_000),
      organizationRole: null,
    });

    await expect(
      gatedService.resendInvitation('inv_revoked', OWNER_ACTOR),
    ).rejects.toThrow(ForbiddenException);
    expect(assertMemberCapacity).toHaveBeenCalledWith(1);
  });

  it('does not double-count capacity when resending an active pending invitation', async () => {
    const assertMemberCapacity = vi.fn();
    const entitlements = {
      assertMemberCapacity,
    } as unknown as PlanEntitlementsService;
    const gatedService = new OrganizationInvitationsService(
      repo as unknown as OrganizationRepository,
      entitlements,
    );

    repo.findInvitationById.mockResolvedValue({
      id: 'inv_pending',
      email: 'pending@velora.io',
      role: 'MEMBER',
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 60_000),
      organizationRole: null,
    });
    repo.updateInvitation.mockResolvedValue({
      id: 'inv_pending',
      email: 'pending@velora.io',
      role: 'MEMBER',
      organizationRoleId: null,
      token: 'abc',
      status: 'PENDING',
      message: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      acceptedAt: null,
      revokedAt: null,
      createdAt: new Date(),
      organizationRole: null,
      invitedBy: null,
      acceptedBy: null,
    });

    await gatedService.resendInvitation('inv_pending', OWNER_ACTOR);
    expect(assertMemberCapacity).not.toHaveBeenCalled();
  });

  it('reports requiresSignIn and hides existingUserName unless signed in as the invited user', async () => {
    const resolveToken = vi.fn().mockResolvedValue({
      user: { id: 'u_other', email: 'other@velora.io' },
    });
    const sessionService = { resolveToken } as unknown as SessionService;
    const publicService = new OrganizationInvitationsService(
      repo as unknown as OrganizationRepository,
      undefined,
      sessionService,
    );

    repo.findPublicInvitationByToken.mockResolvedValue({
      invitation: {
        id: 'inv_existing',
        email: 'existing@velora.io',
        role: 'MEMBER',
        status: 'PENDING',
        message: null,
        expiresAt: new Date(Date.now() + 86_400_000),
        tenant: {
          id: 't_1',
          name: 'Velora HQ',
          slug: 'velora',
          defaultLocale: 'en',
        },
        organizationRole: null,
        invitedBy: null,
      },
      existingUser: {
        id: 'u_existing',
        name: 'Existing User',
        passwordHash: 'scrypt$salt$hash',
      },
    });

    const mismatched = await publicService.getPublicInvitation('tok_1', {
      'x-session-token': 'sess_other',
    });
    expect(mismatched.requiresSignIn).toBe(true);
    expect(mismatched.signedInMatchesEmail).toBe(false);
    expect(mismatched.existingUserName).toBeNull();

    resolveToken.mockResolvedValueOnce({
      user: { id: 'u_existing', email: 'existing@velora.io' },
    });
    const matched = await publicService.getPublicInvitation('tok_1', {
      'x-session-token': 'sess_match',
    });
    expect(matched.requiresSignIn).toBe(true);
    expect(matched.signedInMatchesEmail).toBe(true);
    expect(matched.existingUserName).toBe('Existing User');
  });

  it('forwards authenticatedUserId and propagates rejection when accepting for wrong account or existing member', async () => {
    const sessionService = {
      resolveToken: vi.fn().mockResolvedValue({
        user: { id: 'u_other', email: 'other@velora.io' },
      }),
    } as unknown as SessionService;
    const publicService = new OrganizationInvitationsService(
      repo as unknown as OrganizationRepository,
      undefined,
      sessionService,
    );

    repo.acceptInvitationByToken.mockRejectedValueOnce(
      new ForbiddenException('Sign in with the invited email to accept.'),
    );

    await expect(
      publicService.acceptInvitation(
        'tok_1',
        {},
        { 'x-session-token': 'sess_other' },
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(repo.acceptInvitationByToken).toHaveBeenCalledWith(
      'tok_1',
      expect.objectContaining({ authenticatedUserId: 'u_other' }),
    );
  });
});

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { hashPassword, validatePassword } from '../auth/password.util.js';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type { MemberRole, MemberStatus } from '../generated/prisma/client.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type {
  CreateMemberAccountDto,
  CreateMemberAccountResponseDto,
  CurrentActorResponseDto,
  OrganizationMemberResponseDto,
  TransferOwnershipDto,
  UpdateMemberDto,
} from './dto/member.dto.js';
import { AUDIT_ACTIONS } from './organization.constants.js';
import { OrganizationRepository } from './organization.repository.js';

const VALID_ROLES = new Set<MemberRole>(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']);
const VALID_STATUSES = new Set<MemberStatus>(['ACTIVE', 'SUSPENDED']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;

@Injectable()
export class OrganizationMembersService {
  constructor(
    private readonly repository: OrganizationRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
  ) {}

  getCurrentActor(actor: ActiveActor): CurrentActorResponseDto {
    return {
      userId: actor.userId,
      memberId: actor.memberId,
      name: actor.name,
      email: actor.email,
      avatarUrl: actor.avatarUrl,
      preferredLocale: actor.preferredLocale,
      baseRole: actor.baseRole,
      status: actor.status,
      organizationRoleId: actor.organizationRoleId,
      roleName: actor.roleName,
      roleSlug: actor.roleSlug,
      isSystemRole: actor.isSystemRole,
      permissions: actor.permissions,
    };
  }

  async listMembers(query: {
    search?: string;
    status?: string;
    role?: string;
  }): Promise<OrganizationMemberResponseDto[]> {
    const status =
      query.status && VALID_STATUSES.has(query.status as MemberStatus)
        ? (query.status as MemberStatus)
        : undefined;
    const role =
      query.role && VALID_ROLES.has(query.role as MemberRole)
        ? (query.role as MemberRole)
        : undefined;

    const members = await this.repository.listMembers({
      search: query.search?.trim() || undefined,
      status,
      role,
    });

    return members.map((member) => this.toResponse(member));
  }

  async createMemberAccount(
    input: CreateMemberAccountDto,
    actor: ActiveActor,
  ): Promise<CreateMemberAccountResponseDto> {
    const name = input?.name?.trim();
    const email = input?.email?.trim().toLowerCase();

    if (!name) throw new BadRequestException('Name is required');
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(
        `Name must be ${MAX_NAME_LENGTH} characters or fewer`,
      );
    }
    if (!email || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('Enter a valid email address');
    }

    const passwordError = validatePassword(input?.password);
    if (passwordError) throw new BadRequestException(passwordError);

    await this.repository.ensureSystemRoles();

    let role: MemberRole = 'MEMBER';
    let organizationRoleId: string | null = null;
    let roleLabel = 'Member';

    if (input.organizationRoleId) {
      const organizationRole = await this.repository.findRoleById(
        input.organizationRoleId,
      );
      if (!organizationRole) {
        throw new BadRequestException('Selected role does not exist');
      }
      if (!organizationRole.isSystem) {
        this.entitlements?.assertFeature('customRoles');
      }
      role = organizationRole.baseRole;
      organizationRoleId = organizationRole.id;
      roleLabel = organizationRole.name;
    } else {
      if (input.role !== undefined && !VALID_ROLES.has(input.role)) {
        throw new BadRequestException(`Invalid role "${input.role}"`);
      }
      const slug = (input.role ?? 'MEMBER').toLowerCase();
      const systemRole = await this.repository.findRoleBySlug(slug);
      role = input.role ?? systemRole?.baseRole ?? 'MEMBER';
      organizationRoleId = systemRole?.id ?? null;
      roleLabel = systemRole?.name ?? role;
    }

    if (role === 'OWNER' && actor.baseRole !== 'OWNER') {
      throw new ForbiddenException('Only an Owner can create Owner accounts');
    }

    const createAccount = async () => {
      await this.entitlements?.assertMemberCapacity(1);

      return this.repository.createMemberAccount(
        {
          name,
          email,
          passwordHash: hashPassword(input.password as string),
          role,
          organizationRoleId,
          jobTitle: input.jobTitle?.trim() || null,
          department: input.department?.trim() || null,
          roleLabel,
        },
        {
          actorId: actor.userId,
          action: AUDIT_ACTIONS.MEMBER_CREATED,
          targetType: 'MEMBER',
          metadata: { role: roleLabel },
        },
      );
    };

    const result =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('members', createAccount)
        : await createAccount();

    return {
      ...this.toResponse(result.member),
      accountCreated: result.accountCreated,
    };
  }

  async updateMember(
    memberId: string,
    input: UpdateMemberDto,
    actor?: ActiveActor,
  ): Promise<OrganizationMemberResponseDto> {
    const target = await this.repository.findMemberById(memberId);
    if (!target) {
      throw new NotFoundException('Organization member not found');
    }

    await this.repository.ensureSystemRoles();

    let nextRole = target.role;
    let nextRoleId = target.organizationRoleId;
    let roleChanged = false;
    let nextRoleLabel = target.organizationRole?.name ?? target.role;

    if (input.organizationRoleId !== undefined && input.organizationRoleId) {
      const orgRole = await this.repository.findRoleById(
        input.organizationRoleId,
      );
      if (!orgRole) {
        throw new BadRequestException('Selected role does not exist');
      }
      if (!orgRole.isSystem && orgRole.id !== target.organizationRoleId) {
        this.entitlements?.assertFeature('customRoles');
      }
      nextRole = orgRole.baseRole;
      nextRoleId = orgRole.id;
      nextRoleLabel = orgRole.name;
      roleChanged =
        nextRole !== target.role || nextRoleId !== target.organizationRoleId;
    } else if (input.role !== undefined) {
      if (!VALID_ROLES.has(input.role)) {
        throw new BadRequestException(`Invalid role "${input.role}"`);
      }
      const systemRole = await this.repository.findRoleBySlug(
        input.role.toLowerCase(),
      );
      nextRole = input.role;
      nextRoleId = systemRole?.id ?? null;
      nextRoleLabel = systemRole?.name ?? input.role;
      roleChanged =
        nextRole !== target.role || nextRoleId !== target.organizationRoleId;
    }

    if (roleChanged) {
      if (
        (target.role === 'OWNER' || nextRole === 'OWNER') &&
        actor &&
        actor.baseRole !== 'OWNER'
      ) {
        throw new ForbiddenException(
          'Only an Owner can assign or change Owner memberships',
        );
      }
      if (target.role === 'OWNER' && nextRole !== 'OWNER') {
        const ownerCount = await this.repository.countActiveOwners();
        if (ownerCount <= 1) {
          throw new BadRequestException(
            'Organization must retain at least one active Owner. Transfer ownership first.',
          );
        }
      }
    }

    let statusChanged = false;
    let nextStatus = target.status;
    let reactivating = false;
    if (input.status !== undefined) {
      if (!VALID_STATUSES.has(input.status)) {
        throw new BadRequestException(`Invalid status "${input.status}"`);
      }
      if (input.status !== target.status) {
        statusChanged = true;
        nextStatus = input.status;
        if (input.status === 'ACTIVE') {
          reactivating = true;
        }
        if (input.status === 'SUSPENDED') {
          if (actor && target.id === actor.memberId) {
            throw new BadRequestException(
              'You cannot suspend your own organization membership',
            );
          }
          if (target.role === 'OWNER') {
            if (actor && actor.baseRole !== 'OWNER') {
              throw new ForbiddenException(
                'Only an Owner can suspend an Owner',
              );
            }
            const ownerCount = await this.repository.countActiveOwners();
            if (ownerCount <= 1) {
              throw new BadRequestException(
                'Cannot suspend the last active Owner of the organization',
              );
            }
          }
        }
      }
    }

    const action = roleChanged
      ? AUDIT_ACTIONS.MEMBER_ROLE_UPDATED
      : statusChanged
        ? AUDIT_ACTIONS.MEMBER_STATUS_UPDATED
        : AUDIT_ACTIONS.MEMBER_PROFILE_UPDATED;

    const persistUpdate = async () => {
      if (reactivating) {
        await this.entitlements?.assertMemberCapacity(1);
      }
      return this.repository.updateMember(
        memberId,
        {
          ...(roleChanged
            ? { role: nextRole, organizationRoleId: nextRoleId }
            : {}),
          ...(statusChanged ? { status: nextStatus } : {}),
          ...(input.jobTitle !== undefined
            ? { jobTitle: input.jobTitle?.trim() || null }
            : {}),
          ...(input.department !== undefined
            ? { department: input.department?.trim() || null }
            : {}),
        },
        {
          actorId: actor?.userId ?? null,
          action,
          targetType: 'MEMBER',
          metadata: {
            ...(roleChanged ? { role: nextRoleLabel } : {}),
            ...(statusChanged ? { status: nextStatus } : {}),
          },
        },
      );
    };

    const updated =
      reactivating && typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('members', persistUpdate)
        : await persistUpdate();

    return this.toResponse(updated);
  }

  async removeMember(
    memberId: string,
    actor?: ActiveActor,
  ): Promise<{ removedMemberId: string }> {
    const target = await this.repository.findMemberById(memberId);
    if (!target) {
      throw new NotFoundException('Organization member not found');
    }

    if (actor && target.id === actor.memberId) {
      throw new BadRequestException(
        'You cannot remove your own membership from the organization',
      );
    }

    if (target.role === 'OWNER') {
      if (actor && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException('Only an Owner can remove another Owner');
      }
      const ownerCount = await this.repository.countActiveOwners();
      if (ownerCount <= 1) {
        throw new BadRequestException(
          'Cannot remove the last active Owner. Transfer ownership first.',
        );
      }
    }

    await this.repository.removeMember(memberId, {
      actorId: actor?.userId ?? null,
      action: AUDIT_ACTIONS.MEMBER_REMOVED,
      targetType: 'MEMBER',
      metadata: {
        role: target.organizationRole?.name ?? target.role,
        name: target.user.name,
      },
    });

    return { removedMemberId: memberId };
  }

  async transferOwnership(
    input: TransferOwnershipDto,
    actor: ActiveActor,
  ): Promise<OrganizationMemberResponseDto> {
    if (actor.baseRole !== 'OWNER') {
      throw new ForbiddenException(
        'Only an Owner can transfer organization ownership',
      );
    }

    const targetMemberId = input.targetMemberId?.trim();
    if (!targetMemberId) {
      throw new BadRequestException('targetMemberId is required');
    }
    if (targetMemberId === actor.memberId) {
      throw new BadRequestException(
        'Select another active member to transfer ownership to',
      );
    }

    const target = await this.repository.findMemberById(targetMemberId);
    if (!target) {
      throw new NotFoundException('Target member not found');
    }
    if (target.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Ownership can only be transferred to an active member',
      );
    }

    await this.repository.ensureSystemRoles();
    const [ownerRole, adminRole] = await Promise.all([
      this.repository.findRoleBySlug('owner'),
      this.repository.findRoleBySlug('admin'),
    ]);

    const newOwner = await this.repository.transferOwnership(
      actor.memberId,
      target.id,
      ownerRole?.id ?? null,
      adminRole?.id ?? null,
      {
        actorId: actor.userId,
        action: AUDIT_ACTIONS.OWNERSHIP_TRANSFERRED,
        targetType: 'MEMBER',
        metadata: {
          previousOwnerEmail: actor.email,
          newOwnerEmail: target.user.email,
        },
      },
    );

    return this.toResponse(newOwner);
  }

  private toResponse(member: {
    id: string;
    userId: string;
    role: MemberRole;
    status: MemberStatus;
    organizationRoleId: string | null;
    jobTitle: string | null;
    department: string | null;
    createdAt: Date;
    updatedAt: Date;
    user: {
      id: string;
      name: string;
      email: string;
      preferredLocale: string | null;
    };
    organizationRole: {
      id: string;
      name: string;
      slug: string;
      isSystem: boolean;
    } | null;
  }): OrganizationMemberResponseDto {
    return {
      id: member.id,
      userId: member.user.id,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
      status: member.status,
      organizationRoleId:
        member.organizationRole?.id ?? member.organizationRoleId,
      roleName:
        member.organizationRole?.name ??
        member.role.charAt(0) + member.role.slice(1).toLowerCase(),
      roleSlug: member.organizationRole?.slug ?? member.role.toLowerCase(),
      isSystemRole: member.organizationRole?.isSystem ?? true,
      jobTitle: member.jobTitle,
      department: member.department,
      preferredLocale: member.user.preferredLocale,
      joinedAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }
}

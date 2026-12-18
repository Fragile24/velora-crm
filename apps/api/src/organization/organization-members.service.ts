import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { hashPasswordAsync, validatePassword } from '../auth/password.util.js';
import { isBillingReviewer } from '../billing/billing.config.js';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import type {
  MemberRole,
  MemberStatus,
  Prisma,
} from '../generated/prisma/client.js';
import {
  ROLE_RANK,
  resolveEffectivePermissions,
} from '../rbac/permissions.constants.js';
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
const MAX_MEMBER_TEXT_LENGTH = 120;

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
    search?: unknown;
    status?: unknown;
    role?: unknown;
  }): Promise<OrganizationMemberResponseDto[]> {
    const firstString = (value: unknown): string | undefined =>
      typeof value === 'string'
        ? value
        : Array.isArray(value) && typeof value[0] === 'string'
          ? value[0]
          : undefined;
    const statusValue = firstString(query.status);
    const roleValue = firstString(query.role);
    const searchValue = firstString(query.search);
    const status =
      statusValue && VALID_STATUSES.has(statusValue as MemberStatus)
        ? (statusValue as MemberStatus)
        : undefined;
    const role =
      roleValue && VALID_ROLES.has(roleValue as MemberRole)
        ? (roleValue as MemberRole)
        : undefined;

    const members = await this.repository.listMembers({
      search: searchValue?.trim() || undefined,
      status,
      role,
    });

    return members.map((member) => this.toResponse(member));
  }

  async createMemberAccount(
    rawInput: CreateMemberAccountDto,
    actor: ActiveActor,
  ): Promise<CreateMemberAccountResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as CreateMemberAccountDto);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email =
      typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';

    if (!name) throw new BadRequestException('Name is required');
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(
        `Name must be ${MAX_NAME_LENGTH} characters or fewer`,
      );
    }
    if (!email || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('Enter a valid email address');
    }
    if (isPlatformAdmin(email) || isBillingReviewer(email)) {
      throw new ForbiddenException(
        'Platform administrator and billing reviewer accounts must be provisioned by an operator',
      );
    }

    const passwordError = validatePassword(input.password);
    if (passwordError) throw new BadRequestException(passwordError);

    if (
      input.jobTitle !== undefined &&
      input.jobTitle !== null &&
      typeof input.jobTitle !== 'string'
    ) {
      throw new BadRequestException('Job title must be a string');
    }
    if (
      input.department !== undefined &&
      input.department !== null &&
      typeof input.department !== 'string'
    ) {
      throw new BadRequestException('Department must be a string');
    }

    await this.repository.ensureSystemRoles();

    let role: MemberRole = 'MEMBER';
    let organizationRoleId: string | null = null;
    let roleLabel = 'Member';
    let targetPermissions: string[] = resolveEffectivePermissions('MEMBER');

    if (
      input.organizationRoleId !== undefined &&
      input.organizationRoleId !== null &&
      typeof input.organizationRoleId !== 'string'
    ) {
      throw new BadRequestException('organizationRoleId must be a string');
    }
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
      targetPermissions = resolveEffectivePermissions(
        organizationRole.baseRole,
        organizationRole.permissions,
      );
    } else {
      if (input.role !== undefined && !VALID_ROLES.has(input.role)) {
        throw new BadRequestException(`Invalid role "${input.role}"`);
      }
      const slug = (input.role ?? 'MEMBER').toLowerCase();
      const systemRole = await this.repository.findRoleBySlug(slug);
      role = input.role ?? systemRole?.baseRole ?? 'MEMBER';
      organizationRoleId = systemRole?.id ?? null;
      roleLabel = systemRole?.name ?? role;
      targetPermissions = resolveEffectivePermissions(
        role,
        systemRole?.permissions,
      );
    }

    this.assertCanAssignRole(actor, role, targetPermissions, 'create');

    const passwordHash = await hashPasswordAsync(input.password as string);

    const createAccount = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (tx) {
        await this.entitlements?.assertMemberCapacity(1, undefined, tx);
      } else {
        await this.entitlements?.assertMemberCapacity(1);
      }

      const payload = {
        name,
        email,
        passwordHash,
        role,
        organizationRoleId,
        jobTitle: input.jobTitle?.trim().slice(0, MAX_MEMBER_TEXT_LENGTH) || null,
        department:
          input.department?.trim().slice(0, MAX_MEMBER_TEXT_LENGTH) || null,
        roleLabel,
      };
      const audit = {
        actorId: actor.userId,
        action: AUDIT_ACTIONS.MEMBER_CREATED,
        targetType: 'MEMBER' as const,
        metadata: { role: roleLabel },
      };
      return tx
        ? this.repository.createMemberAccount(payload, audit, tx, tenantId)
        : this.repository.createMemberAccount(payload, audit);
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
    rawInput: UpdateMemberDto,
    actor?: ActiveActor,
  ): Promise<OrganizationMemberResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdateMemberDto);
    const target = await this.repository.findMemberById(memberId);
    if (!target) {
      throw new NotFoundException('Organization member not found');
    }

    if (
      input.jobTitle !== undefined &&
      input.jobTitle !== null &&
      typeof input.jobTitle !== 'string'
    ) {
      throw new BadRequestException('Job title must be a string');
    }
    if (
      input.department !== undefined &&
      input.department !== null &&
      typeof input.department !== 'string'
    ) {
      throw new BadRequestException('Department must be a string');
    }

    if (actor && target.id !== actor.memberId && actor.baseRole !== 'OWNER') {
      if (ROLE_RANK[target.role] >= ROLE_RANK[actor.baseRole]) {
        throw new ForbiddenException(
          'You cannot modify a member with equal or higher rank than your own',
        );
      }
    }

    await this.repository.ensureSystemRoles();

    let nextRole = target.role;
    let nextRoleId = target.organizationRoleId;
    let roleChanged = false;
    let nextRoleLabel = target.organizationRole?.name ?? target.role;
    let targetPermissions: string[] = resolveEffectivePermissions(
      target.role,
      target.organizationRole?.permissions,
    );

    if (
      input.organizationRoleId !== undefined &&
      input.organizationRoleId !== null &&
      typeof input.organizationRoleId !== 'string'
    ) {
      throw new BadRequestException('organizationRoleId must be a string');
    }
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
      targetPermissions = resolveEffectivePermissions(
        orgRole.baseRole,
        orgRole.permissions,
      );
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
      targetPermissions = resolveEffectivePermissions(
        nextRole,
        systemRole?.permissions,
      );
      roleChanged =
        nextRole !== target.role || nextRoleId !== target.organizationRoleId;
    }

    if (roleChanged) {
      if (actor && target.id === actor.memberId && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException('You cannot change your own role');
      }
      if (actor) {
        if (target.role === 'OWNER' && actor.baseRole !== 'OWNER') {
          throw new ForbiddenException(
            'Only an Owner can assign or change Owner memberships',
          );
        }
        this.assertCanAssignRole(actor, nextRole, targetPermissions, 'assign');
      }
      if (
        target.role === 'OWNER' &&
        target.status === 'ACTIVE' &&
        nextRole !== 'OWNER'
      ) {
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

    const persistUpdate = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      if (reactivating) {
        if (tx) {
          await this.entitlements?.assertMemberCapacity(1, undefined, tx);
        } else {
          await this.entitlements?.assertMemberCapacity(1);
        }
      }
      const updateData: Prisma.TenantMemberUncheckedUpdateInput = {
        ...(roleChanged
          ? { role: nextRole, organizationRoleId: nextRoleId }
          : {}),
        ...(statusChanged ? { status: nextStatus } : {}),
        ...(input.jobTitle !== undefined
          ? {
              jobTitle:
                input.jobTitle?.trim().slice(0, MAX_MEMBER_TEXT_LENGTH) ||
                null,
            }
          : {}),
        ...(input.department !== undefined
          ? {
              department:
                input.department?.trim().slice(0, MAX_MEMBER_TEXT_LENGTH) ||
                null,
            }
          : {}),
      };
      const audit = {
        actorId: actor?.userId ?? null,
        action,
        targetType: 'MEMBER' as const,
        metadata: {
          ...(roleChanged ? { role: nextRoleLabel } : {}),
          ...(statusChanged ? { status: nextStatus } : {}),
        },
      };
      return tx
        ? this.repository.updateMember(memberId, updateData, audit, tx, tenantId)
        : this.repository.updateMember(memberId, updateData, audit);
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

    if (actor && actor.baseRole !== 'OWNER') {
      if (ROLE_RANK[target.role] >= ROLE_RANK[actor.baseRole]) {
        throw new ForbiddenException(
          'You cannot remove a member with equal or higher rank than your own',
        );
      }
    }

    if (target.role === 'OWNER') {
      if (actor && actor.baseRole !== 'OWNER') {
        throw new ForbiddenException('Only an Owner can remove another Owner');
      }
      if (target.status === 'ACTIVE') {
        const ownerCount = await this.repository.countActiveOwners();
        if (ownerCount <= 1) {
          throw new BadRequestException(
            'Cannot remove the last active Owner. Transfer ownership first.',
          );
        }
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

  private assertCanAssignRole(
    actor: ActiveActor,
    targetRole: MemberRole,
    targetPermissions: readonly string[],
    verb: 'create' | 'assign',
  ): void {
    if (actor.baseRole === 'OWNER') return;
    if (targetRole === 'OWNER') {
      throw new ForbiddenException(
        verb === 'create'
          ? 'Only an Owner can create Owner accounts'
          : 'Only an Owner can assign or change Owner memberships',
      );
    }
    if (ROLE_RANK[targetRole] > ROLE_RANK[actor.baseRole]) {
      throw new ForbiddenException(
        'You cannot assign a role higher than your own workspace tier',
      );
    }
    const held = new Set<string>(actor.permissions);
    const exceeds = targetPermissions.some((perm) => !held.has(perm));
    if (exceeds) {
      throw new ForbiddenException(
        'You cannot assign a role that includes permissions you do not hold',
      );
    }
  }

  async transferOwnership(
    rawInput: TransferOwnershipDto,
    actor: ActiveActor,
  ): Promise<OrganizationMemberResponseDto> {
    if (actor.baseRole !== 'OWNER') {
      throw new ForbiddenException(
        'Only an Owner can transfer organization ownership',
      );
    }
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as TransferOwnershipDto);
    if (
      input.targetMemberId !== undefined &&
      input.targetMemberId !== null &&
      typeof input.targetMemberId !== 'string'
    ) {
      throw new BadRequestException('targetMemberId must be a string');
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

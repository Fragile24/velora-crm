import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { normalizeOptionalAvatarUrl } from '../common/validation/url.util.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  AUDIT_ACTIONS,
  SUPPORTED_LOCALE_SET,
} from '../organization/organization.constants.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import type { ChangePasswordDto } from './dto/auth.dto.js';
import type { AccountProfileDto, UpdateAccountDto } from './dto/account.dto.js';
import {
  hashPasswordAsync,
  validatePassword,
  verifyPasswordAsync,
} from './password.util.js';
import { SessionService } from './session.service.js';

const MAX_NAME_LENGTH = 120;
const MAX_PROFILE_FIELD_LENGTH = 120;

@Injectable()
export class AccountService {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly authRepository: AuthRepository,
    private readonly authService: AuthService,
    private readonly sessionService: SessionService,
  ) {}

  async getProfile(actor: ActiveActor): Promise<AccountProfileDto> {
    const member = await this.tenantDb.withTenant(async (tx, tenantId) =>
      tx.tenantMember.findUnique({
        where: {
          tenantId_userId: { tenantId, userId: actor.userId },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              preferredLocale: true,
            },
          },
          tenant: {
            select: { id: true, name: true, slug: true },
          },
          organizationRole: {
            select: {
              id: true,
              name: true,
              slug: true,
              isSystem: true,
            },
          },
        },
      }),
    );

    if (!member) {
      throw new NotFoundException('Member profile not found');
    }

    const [activeSession, workspaces] = await Promise.all([
      this.sessionService.findActiveForUser(actor.userId),
      this.authService.listWorkspaces(actor.userId),
    ]);

    return {
      userId: member.user.id,
      memberId: member.id,
      name: member.user.name,
      email: member.user.email,
      avatarUrl: member.user.avatarUrl,
      preferredLocale: member.user.preferredLocale,
      jobTitle: member.jobTitle,
      department: member.department,
      role: member.role,
      roleName:
        member.organizationRole?.name ??
        member.role.charAt(0) + member.role.slice(1).toLowerCase(),
      roleSlug: member.organizationRole?.slug ?? member.role.toLowerCase(),
      isSystemRole: member.organizationRole?.isSystem ?? true,
      joinedAt: member.createdAt,
      workspace: {
        id: member.tenant.id,
        name: member.tenant.name,
        slug: member.tenant.slug,
      },
      session: activeSession
        ? {
            ...this.sessionService.toSessionDto(activeSession),
            current: activeSession.id === actor.sessionId,
          }
        : null,
      workspaces,
    };
  }

  async updateProfile(
    actor: ActiveActor,
    rawInput: UpdateAccountDto,
  ): Promise<AccountProfileDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdateAccountDto);
    const userData: Prisma.UserUpdateInput = {};
    const memberData: Prisma.TenantMemberUpdateInput = {};
    const changedFields: string[] = [];

    if (input.name !== undefined) {
      if (typeof input.name !== 'string') {
        throw new BadRequestException('Name must be a string');
      }
      const name = input.name.trim();
      if (!name) throw new BadRequestException('Name cannot be empty');
      if (name.length > MAX_NAME_LENGTH) {
        throw new BadRequestException(
          `Name must be at most ${MAX_NAME_LENGTH} characters`,
        );
      }
      userData.name = name;
      changedFields.push('name');
    }

    if (input.avatarUrl !== undefined) {
      userData.avatarUrl = normalizeOptionalAvatarUrl(input.avatarUrl);
      changedFields.push('avatarUrl');
    }

    if (input.preferredLocale !== undefined) {
      if (input.preferredLocale === null || input.preferredLocale === '') {
        userData.preferredLocale = null;
      } else {
        if (typeof input.preferredLocale !== 'string') {
          throw new BadRequestException('Preferred language is invalid');
        }
        const locale = input.preferredLocale.trim().toLowerCase();
        if (!SUPPORTED_LOCALE_SET.has(locale)) {
          throw new BadRequestException(`Unsupported language "${locale}"`);
        }
        userData.preferredLocale = locale;
      }
      changedFields.push('preferredLocale');
    }

    if (input.jobTitle !== undefined) {
      memberData.jobTitle = this.normalizeProfileField(
        input.jobTitle,
        'Job title',
      );
      changedFields.push('jobTitle');
    }

    if (input.department !== undefined) {
      memberData.department = this.normalizeProfileField(
        input.department,
        'Department',
      );
      changedFields.push('department');
    }

    if (changedFields.length > 0) {
      await this.tenantDb.withTenant(async (tx, tenantId) => {
        if (Object.keys(userData).length > 0) {
          await tx.user.update({
            where: { id: actor.userId },
            data: userData,
          });
        }

        if (Object.keys(memberData).length > 0) {
          await tx.tenantMember.update({
            where: {
              tenantId_userId: { tenantId, userId: actor.userId },
            },
            data: memberData,
          });
        }

        await this.writeProfileAudit(tx, tenantId, actor, changedFields);
      });
    }

    return this.getProfile(actor);
  }

  async completeOnboarding(
    actor: ActiveActor,
  ): Promise<{ completedAt: Date }> {
    const updated = await this.tenantDb.withTenant((tx) =>
      tx.user.update({
        where: { id: actor.userId },
        data: { onboardingCompletedAt: new Date() },
        select: { onboardingCompletedAt: true },
      }),
    );

    return { completedAt: updated.onboardingCompletedAt ?? new Date() };
  }

  async changePassword(
    actor: ActiveActor,
    rawInput: ChangePasswordDto,
    meta?: {
      ipAddress: string | null;
      userAgent: string | null;
      deviceLabel: string | null;
    },
  ): Promise<{ changed: boolean; rotatedToken?: string }> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as ChangePasswordDto);
    const currentPassword =
      typeof input.currentPassword === 'string' ? input.currentPassword : '';
    const newPassword =
      typeof input.newPassword === 'string' ? input.newPassword : '';

    if (!currentPassword) {
      throw new BadRequestException('Current password is required');
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      throw new BadRequestException(passwordError);
    }

    const user = await this.authRepository.findUserWithPassword(actor.userId);
    if (
      !user ||
      !(await verifyPasswordAsync(currentPassword, user.passwordHash))
    ) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }

    await this.authRepository.updatePassword(
      actor.userId,
      await hashPasswordAsync(newPassword),
    );

    if (meta && typeof this.sessionService.createSession === 'function') {
      const created = await this.sessionService.createSession(actor.userId, meta);
      return { changed: true, rotatedToken: created.token };
    }

    await this.sessionService.revokeAllForUser(
      actor.userId,
      'PASSWORD_CHANGED',
      actor.sessionId,
    );

    return { changed: true };
  }

  private normalizeProfileField(
    value: unknown,
    fieldName: string,
  ): string | null {
    if (value === null) return null;
    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string`);
    }
    const trimmed = value.trim();
    if (trimmed.length > MAX_PROFILE_FIELD_LENGTH) {
      throw new BadRequestException(
        `${fieldName} must be at most ${MAX_PROFILE_FIELD_LENGTH} characters`,
      );
    }
    return trimmed || null;
  }

  private writeProfileAudit(
    tx: TenantTransactionClient,
    tenantId: string,
    actor: ActiveActor,
    changedFields: string[],
  ) {
    return tx.organizationAuditLog.create({
      data: {
        tenantId,
        actorId: actor.userId,
        action: AUDIT_ACTIONS.MEMBER_PROFILE_UPDATED,
        targetType: 'MEMBER',
        targetId: actor.memberId,
        targetLabel: actor.name,
        metadata: { changedFields },
      },
    });
  }
}

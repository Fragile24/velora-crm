import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { MemberRole } from '../generated/prisma/client.js';
import { AuthRepository } from './auth.repository.js';
import {
  type AuthRequestMeta,
  type AuthSessionResponseDto,
  type AuthUserDto,
  type AuthWorkspaceDto,
  type SignInDto,
  type SignInResponseDto,
} from './dto/auth.dto.js';
import { normalizeEmail, verifyPassword } from './password.util.js';
import { SessionService } from './session.service.js';

type MembershipRow = {
  role: MemberRole;
  organizationRoleId: string | null;
  organizationRole: {
    id: string;
    name: string;
    slug: string;
    isSystem: boolean;
  } | null;
  tenant: {
    id: string;
    name: string;
    slug: string;
    plan: 'FREE' | 'PRO' | 'ENTERPRISE';
    status: 'ACTIVE' | 'SUSPENDED';
  };
};

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly sessionService: SessionService,
  ) {}

  async signIn(
    input: SignInDto,
    meta: AuthRequestMeta,
  ): Promise<{
    token: string;
    response: SignInResponseDto;
  }> {
    const email = normalizeEmail(input.email);
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const found = await this.repository.findUserForSignIn(email);
    if (
      !found ||
      !found.user.passwordHash ||
      !verifyPassword(password, found.user.passwordHash)
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createSignInResult(
      found.user,
      found.memberships,
      input.tenantSlug,
      meta,
    );
  }

  async signInWithOAuth(
    userId: string,
    requestedTenantSlug: string | undefined,
    meta: AuthRequestMeta,
  ): Promise<{
    token: string;
    response: SignInResponseDto;
  }> {
    const [user, memberships] = await Promise.all([
      this.repository.findUserById(userId),
      this.repository.findMembershipsForUser(userId),
    ]);

    if (!user) {
      throw new ForbiddenException('Account not found');
    }

    return this.createSignInResult(
      user,
      memberships,
      requestedTenantSlug,
      meta,
    );
  }

  private async createSignInResult(
    user: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
      preferredLocale: string | null;
      onboardingCompletedAt: Date | null;
    },
    memberships: MembershipRow[],
    requestedTenantSlug: string | undefined,
    meta: AuthRequestMeta,
  ): Promise<{
    token: string;
    response: SignInResponseDto;
  }> {
    const workspaces = memberships.map((membership) =>
      this.toWorkspace(membership),
    );
    if (workspaces.length === 0) {
      throw new ForbiddenException(
        'Your account is not an active member of any workspace',
      );
    }

    const requestedSlug =
      typeof requestedTenantSlug === 'string'
        ? requestedTenantSlug.trim().toLowerCase()
        : '';
    const selected = requestedSlug
      ? workspaces.find((workspace) => workspace.slug === requestedSlug)
      : workspaces[0];

    if (!selected) {
      throw new ForbiddenException('You do not have access to that workspace');
    }

    const { token, session, replacedExistingSession } =
      await this.sessionService.createSession(user.id, meta);

    return {
      token,
      response: {
        user: this.toUser(user),
        tenantSlug: selected.slug,
        workspaces,
        session: this.sessionService.toSessionDto(session),
        replacedExistingSession,
      },
    };
  }

  async getSession(rawToken: string): Promise<AuthSessionResponseDto> {
    const { session, user } = await this.sessionService.resolveToken(rawToken);
    const memberships = await this.repository.findMembershipsForUser(user.id);

    return {
      user,
      session: this.sessionService.toSessionDto(session),
      workspaces: memberships.map((membership) => this.toWorkspace(membership)),
    };
  }

  async signOut(rawToken: string): Promise<{ signedOut: boolean }> {
    await this.sessionService.revokeToken(rawToken, 'SIGNED_OUT');
    return { signedOut: true };
  }

  async listWorkspaces(userId: string): Promise<AuthWorkspaceDto[]> {
    const memberships = await this.repository.findMembershipsForUser(userId);
    return memberships.map((membership) => this.toWorkspace(membership));
  }

  private toUser(user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    preferredLocale: string | null;
    onboardingCompletedAt: Date | null;
  }): AuthUserDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      preferredLocale: user.preferredLocale,
      onboardingCompletedAt: user.onboardingCompletedAt,
    };
  }

  private toWorkspace(membership: MembershipRow): AuthWorkspaceDto {
    return {
      id: membership.tenant.id,
      name: membership.tenant.name,
      slug: membership.tenant.slug,
      plan: membership.tenant.plan,
      status: membership.tenant.status,
      role: membership.role,
      roleName:
        membership.organizationRole?.name ??
        membership.role.charAt(0) + membership.role.slice(1).toLowerCase(),
      organizationRoleId:
        membership.organizationRole?.id ?? membership.organizationRoleId,
    };
  }
}

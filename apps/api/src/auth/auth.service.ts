import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { isBillingReviewer } from '../billing/billing.config.js';
import type { MemberRole } from '../generated/prisma/client.js';
import {
  isValidTimezone,
  SUPPORTED_LOCALE_SET,
} from '../organization/organization.constants.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import { PlatformLaunchService } from '../platform-admin/platform-launch.service.js';
import { AuthRepository } from './auth.repository.js';
import {
  type AuthRequestMeta,
  type AuthSessionResponseDto,
  type AuthUserDto,
  type AuthWorkspaceDto,
  type SignInDto,
  type SignInResponseDto,
  type SignUpDto,
} from './dto/auth.dto.js';
import {
  hashPasswordAsync,
  normalizeEmail,
  validatePassword,
  verifyPasswordAsync,
} from './password.util.js';
import { SessionService } from './session.service.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_WORKSPACE_NAME_LENGTH = 120;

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
    defaultLocale?: string;
    timezone?: string;
    defaultCurrency?: string;
    dateFormat?: string;
    timeFormat?: string;
    weekStartsOn?: number;
    fiscalYearStartMonth?: number;
  };
};

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly sessionService: SessionService,
    @Optional() private readonly launchService?: PlatformLaunchService,
  ) {}

  async signUp(
    input: SignUpDto,
    meta: AuthRequestMeta,
  ): Promise<{
    token: string;
    response: SignInResponseDto;
  }> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name) {
      throw new BadRequestException('Full name is required');
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(
        `Name must be ${MAX_NAME_LENGTH} characters or fewer`,
      );
    }

    const email = normalizeEmail(input.email);
    if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('A valid email address is required');
    }

    const workspaceName =
      typeof input.workspaceName === 'string' ? input.workspaceName.trim() : '';
    if (!workspaceName) {
      throw new BadRequestException('Workspace name is required');
    }
    if (workspaceName.length > MAX_WORKSPACE_NAME_LENGTH) {
      throw new BadRequestException(
        `Workspace name must be 1 to ${MAX_WORKSPACE_NAME_LENGTH} characters`,
      );
    }

    const password = typeof input.password === 'string' ? input.password : '';
    const passwordError = validatePassword(password);
    if (passwordError) {
      throw new BadRequestException(passwordError);
    }

    if (
      this.launchService &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw new ServiceUnavailableException(
        'Velora CRM is launching soon. Check back shortly.',
      );
    }

    if (isPlatformAdmin(email) || isBillingReviewer(email)) {
      throw new ForbiddenException(
        'Platform administrator accounts must be provisioned by an operator',
      );
    }

    const requestedLocale =
      typeof input.locale === 'string' ? input.locale.trim().toLowerCase() : '';
    const defaultLocale = SUPPORTED_LOCALE_SET.has(requestedLocale)
      ? requestedLocale
      : 'en';

    const requestedTimezone =
      typeof input.timezone === 'string' ? input.timezone.trim() : '';
    const timezone =
      requestedTimezone && isValidTimezone(requestedTimezone)
        ? requestedTimezone
        : 'UTC';

    const defaultCurrency = defaultLocale === 'vi' ? 'VND' : 'USD';

    const created = await this.repository.createAccountWithWorkspace({
      name,
      email,
      passwordHash: await hashPasswordAsync(password),
      workspaceName,
      defaultLocale,
      timezone,
      defaultCurrency,
    });

    if (!created) {
      throw new ConflictException('An account with this email already exists');
    }

    return this.createSignInResult(
      created.user,
      created.memberships,
      created.memberships[0]?.tenant.slug,
      meta,
    );
  }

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
    if (!(await verifyPasswordAsync(password, found?.user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!found) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (
      this.launchService &&
      !isPlatformAdmin(found.user.email) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw new ServiceUnavailableException(
        'Velora CRM is launching soon. Check back shortly.',
      );
    }

    return this.createSignInResult(
      found.user,
      found.memberships,
      input.tenantSlug,
      meta,
      false,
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

    if (
      this.launchService &&
      !isPlatformAdmin(user.email) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw new ServiceUnavailableException(
        'Velora CRM is launching soon. Check back shortly.',
      );
    }

    return this.createSignInResult(
      user,
      memberships,
      requestedTenantSlug,
      meta,
      true,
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
    fallbackToDefaultWorkspace = false,
  ): Promise<{
    token: string;
    response: SignInResponseDto;
  }> {
    const workspaces = memberships.map((membership) =>
      this.toWorkspace(membership),
    );
    if (workspaces.length === 0) {
      if (isPlatformAdmin(user.email) || isBillingReviewer(user.email)) {
        const { token, session, replacedExistingSession } =
          await this.sessionService.createSession(user.id, meta);
        return {
          token,
          response: {
            user: this.toUser(user),
            tenantSlug: '',
            workspaces: [],
            session: this.sessionService.toSessionDto(session),
            replacedExistingSession,
          },
        };
      }
      throw new ForbiddenException(
        'Your account is not an active member of any workspace',
      );
    }

    const requestedSlug =
      typeof requestedTenantSlug === 'string'
        ? requestedTenantSlug.trim().toLowerCase()
        : '';
    const matched = requestedSlug
      ? workspaces.find((workspace) => workspace.slug === requestedSlug)
      : workspaces[0];
    const selected =
      matched ?? (fallbackToDefaultWorkspace ? workspaces[0] : undefined);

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
    if (
      this.launchService &&
      !user.isPlatformAdmin &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw new ServiceUnavailableException(
        'Velora CRM is launching soon. Check back shortly.',
      );
    }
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
      isPlatformAdmin: isPlatformAdmin(user.email),
      isBillingReviewer: isBillingReviewer(user.email),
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
      defaultLocale: membership.tenant.defaultLocale ?? 'en',
      timezone: membership.tenant.timezone ?? 'UTC',
      defaultCurrency: membership.tenant.defaultCurrency ?? 'USD',
      dateFormat: membership.tenant.dateFormat ?? 'YYYY-MM-DD',
      timeFormat: membership.tenant.timeFormat ?? '24h',
      weekStartsOn: membership.tenant.weekStartsOn ?? 1,
      fiscalYearStartMonth: membership.tenant.fiscalYearStartMonth ?? 1,
    };
  }
}

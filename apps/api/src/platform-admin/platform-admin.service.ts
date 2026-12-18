import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import {
  PLAN_ORDER,
  addInterval,
  isBillingInterval,
  isPaidPlan,
} from '../billing/billing.constants.js';
import { cancelStripeSubscription } from '../billing/providers/stripe.provider.js';
import { getStripeConfig } from '../billing/billing.config.js';
import { BillingRepository } from '../billing/billing.repository.js';
import { PrismaService } from '../database/prisma.service.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type {
  BillingInterval,
  BillingPaymentStatus,
  BillingSubscriptionStatus,
  Prisma,
  TenantPlan,
  TenantStatus,
} from '../generated/prisma/client.js';
import {
  AUDIT_ACTIONS,
  isValidTimezone,
  SUPPORTED_CURRENCY_SET,
  SUPPORTED_LOCALE_SET,
} from '../organization/organization.constants.js';
import {
  ALL_REPAIR_ACTIONS,
  inspectTenantDiagnostics,
  runTenantRepairAction,
} from './platform-admin.diagnostics.js';
import { isPlatformAdmin } from './platform-admin.config.js';
import type {
  OverrideTenantPlanDto,
  PlatformOverviewSummaryDto,
  PlatformTenantDetailDto,
  PlatformTenantListItemDto,
  RepairActionKey,
  ResolveTenantPaymentDto,
  RunTenantRepairsDto,
  TenantRepairResultDto,
  UpdatePlatformTenantDto,
} from './platform-admin.types.js';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_PLANS = new Set<TenantPlan>(['FREE', 'PRO', 'ENTERPRISE']);
const VALID_TENANT_STATUSES = new Set<TenantStatus>(['ACTIVE', 'SUSPENDED']);
const VALID_SUB_STATUSES = new Set<BillingSubscriptionStatus>([
  'ACTIVE',
  'PAST_DUE',
  'CANCELED',
]);
const VALID_REPAIR_SET = new Set<RepairActionKey>(ALL_REPAIR_ACTIONS);
@Injectable()
export class PlatformAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantDbService,
    @Optional() private readonly billingRepository?: BillingRepository,
  ) {}
  async listTenants(params: {
    search?: string;
    plan?: string;
    status?: string;
  }): Promise<{
    summary: PlatformOverviewSummaryDto;
    tenants: PlatformTenantListItemDto[];
  }> {
    const search = typeof params.search === 'string' ? params.search.trim() : '';
    const planFilter =
      typeof params.plan === 'string' && VALID_PLANS.has(params.plan as TenantPlan)
        ? (params.plan as TenantPlan)
        : undefined;
    const statusFilter =
      typeof params.status === 'string' &&
      VALID_TENANT_STATUSES.has(params.status as TenantStatus)
        ? (params.status as TenantStatus)
        : undefined;
    const where: Prisma.TenantWhereInput = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { id: { equals: search } },
      ];
    }
    if (planFilter) where.plan = planFilter;
    if (statusFilter) where.status = statusFilter;
    const [
      allTenantsCount,
      activeTenantsCount,
      suspendedTenantsCount,
      paidTenantsCount,
      totalUsers,
      filteredTenants,
      allTenantIds,
    ] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      this.prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.tenant.count({ where: { plan: { not: 'FREE' } } }),
      this.prisma.user.count(),
      this.prisma.tenant.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.tenant.findMany({ select: { id: true } }),
    ]);
    const enriched: PlatformTenantListItemDto[] = [];
    const batchSize = 5;
    for (let i = 0; i < filteredTenants.length; i += batchSize) {
      const batch = filteredTenants.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (tenant) => {
          const stats = await this.tenantDb.withExplicitTenant(
            tenant.id,
            async (tx, tenantId) => {
              const [memberCount, activeMemberCount, pendingPaymentCount, sub] =
                await Promise.all([
                  tx.tenantMember.count({ where: { tenantId } }),
                  tx.tenantMember.count({
                    where: { tenantId, status: 'ACTIVE' },
                  }),
                  tx.billingPayment.count({
                    where: {
                      tenantId,
                      provider: 'BANK',
                      status: { in: ['PENDING', 'AWAITING_REVIEW'] },
                    },
                  }),
                  tx.billingSubscription.findUnique({
                    where: { tenantId },
                    select: { status: true, currentPeriodEnd: true },
                  }),
                ]);
              return {
                memberCount,
                activeMemberCount,
                pendingPaymentCount,
                subscriptionStatus: sub?.status ?? null,
                subscriptionPeriodEnd: sub?.currentPeriodEnd ?? null,
              };
            },
          );
          return {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            plan: tenant.plan,
            status: tenant.status,
            defaultLocale: tenant.defaultLocale,
            timezone: tenant.timezone,
            defaultCurrency: tenant.defaultCurrency,
            createdAt: tenant.createdAt,
            updatedAt: tenant.updatedAt,
            ...stats,
          };
        }),
      );
      enriched.push(...batchResults);
    }
    let pendingBankPayments = 0;
    if (allTenantIds.length > 0) {
      pendingBankPayments = await this.tenantDb.withExplicitTenant(
        allTenantIds[0].id,
        async (tx) => {
          let sum = 0;
          for (const tenant of allTenantIds) {
            await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;
            sum += await tx.billingPayment.count({
              where: {
                tenantId: tenant.id,
                provider: 'BANK',
                status: { in: ['PENDING', 'AWAITING_REVIEW'] },
              },
            });
          }
          return sum;
        },
      );
    }
    return {
      summary: {
        totalTenants: allTenantsCount,
        activeTenants: activeTenantsCount,
        suspendedTenants: suspendedTenantsCount,
        paidTenants: paidTenantsCount,
        totalUsers,
        pendingBankPayments,
      },
      tenants: enriched,
    };
  }
  async getTenantDetail(
    tenantId: string,
    actor?: AuthUserDto,
  ): Promise<PlatformTenantDetailDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }
    const isPlatformAdminActor = !actor || isPlatformAdmin(actor.email);
    if (!isPlatformAdminActor) {
      const scoped = await this.tenantDb.withExplicitTenant(
        tenant.id,
        async (tx, activeTenantId) => {
          const [subscription, payments] = await Promise.all([
            tx.billingSubscription.findUnique({
              where: { tenantId: activeTenantId },
            }),
            tx.billingPayment.findMany({
              where: { tenantId: activeTenantId },
              orderBy: { createdAt: 'desc' },
              take: 30,
            }),
          ]);
          return { subscription, payments };
        },
      );
      return {
        tenant: {
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
          plan: tenant.plan,
          status: tenant.status,
          defaultLocale: tenant.defaultLocale,
          timezone: tenant.timezone,
          defaultCurrency: tenant.defaultCurrency,
          website: tenant.website,
          phone: tenant.phone,
          industry: tenant.industry,
          createdAt: tenant.createdAt,
          updatedAt: tenant.updatedAt,
        },
        subscription: scoped.subscription
          ? {
              id: scoped.subscription.id,
              plan: scoped.subscription.plan,
              status: scoped.subscription.status,
              provider: scoped.subscription.provider,
              interval: scoped.subscription.interval,
              currentPeriodStart: scoped.subscription.currentPeriodStart,
              currentPeriodEnd: scoped.subscription.currentPeriodEnd,
              cancelAtPeriodEnd: scoped.subscription.cancelAtPeriodEnd,
              stripeCustomerId: scoped.subscription.stripeCustomerId,
              stripeSubscriptionId: scoped.subscription.stripeSubscriptionId,
            }
          : null,
        payments: scoped.payments.map((p) => ({
          id: p.id,
          reference: p.reference,
          provider: p.provider,
          status: p.status,
          plan: p.plan,
          interval: p.interval,
          amount: p.amount,
          currency: p.currency,
          description: p.description,
          paidAt: p.paidAt,
          periodEnd: p.periodEnd,
          createdAt: p.createdAt,
        })),
      };
    }
    const now = new Date();
    const scoped = await this.tenantDb.withExplicitTenant(
      tenant.id,
      async (tx, activeTenantId) => {
        const [
          subscription,
          roles,
          members,
          invitations,
          payments,
          auditLogs,
          diagnostics,
          leads,
          contacts,
          accounts,
          deals,
          activities,
          campaigns,
          notes,
          documents,
          dashboards,
          storageAgg,
        ] = await Promise.all([
          tx.billingSubscription.findUnique({
            where: { tenantId: activeTenantId },
          }),
          tx.organizationRole.findMany({
            where: { tenantId: activeTenantId },
            orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
          }),
          tx.tenantMember.findMany({
            where: { tenantId: activeTenantId },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  onboardingCompletedAt: true,
                  _count: {
                    select: {
                      sessions: {
                        where: { revokedAt: null, expiresAt: { gt: now } },
                      },
                    },
                  },
                },
              },
              organizationRole: {
                select: { id: true, name: true, slug: true },
              },
            },
            orderBy: { createdAt: 'asc' },
          }),
          tx.organizationInvitation.findMany({
            where: { tenantId: activeTenantId },
            orderBy: { createdAt: 'desc' },
            take: 30,
          }),
          tx.billingPayment.findMany({
            where: { tenantId: activeTenantId },
            orderBy: { createdAt: 'desc' },
            take: 30,
          }),
          tx.organizationAuditLog.findMany({
            where: { tenantId: activeTenantId },
            include: {
              actor: { select: { name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 30,
          }),
          inspectTenantDiagnostics(tx, activeTenantId, tenant.plan),
          tx.lead.count({ where: { tenantId: activeTenantId } }),
          tx.contact.count({ where: { tenantId: activeTenantId } }),
          tx.account.count({ where: { tenantId: activeTenantId } }),
          tx.deal.count({ where: { tenantId: activeTenantId } }),
          tx.activity.count({ where: { tenantId: activeTenantId } }),
          tx.campaign.count({ where: { tenantId: activeTenantId } }),
          tx.note.count({ where: { tenantId: activeTenantId } }),
          tx.document.count({ where: { tenantId: activeTenantId } }),
          tx.analyticsDashboard.count({ where: { tenantId: activeTenantId } }),
          tx.document.aggregate({
            where: { tenantId: activeTenantId },
            _sum: { sizeBytes: true },
          }),
        ]);
        return {
          subscription,
          roles,
          members,
          invitations,
          payments,
          auditLogs,
          diagnostics,
          counts: {
            leads,
            contacts,
            accounts,
            deals,
            activities,
            campaigns,
            notes,
            documents,
            dashboards,
            storageBytes: storageAgg._sum.sizeBytes ?? 0,
          },
        };
      },
    );
    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        plan: tenant.plan,
        status: tenant.status,
        defaultLocale: tenant.defaultLocale,
        timezone: tenant.timezone,
        defaultCurrency: tenant.defaultCurrency,
        website: tenant.website,
        phone: tenant.phone,
        industry: tenant.industry,
        createdAt: tenant.createdAt,
        updatedAt: tenant.updatedAt,
      },
      subscription: scoped.subscription
        ? {
            id: scoped.subscription.id,
            plan: scoped.subscription.plan,
            status: scoped.subscription.status,
            provider: scoped.subscription.provider,
            interval: scoped.subscription.interval,
            currentPeriodStart: scoped.subscription.currentPeriodStart,
            currentPeriodEnd: scoped.subscription.currentPeriodEnd,
            cancelAtPeriodEnd: scoped.subscription.cancelAtPeriodEnd,
            stripeCustomerId: scoped.subscription.stripeCustomerId,
            stripeSubscriptionId: scoped.subscription.stripeSubscriptionId,
          }
        : null,
      counts: scoped.counts,
      diagnostics: scoped.diagnostics,
      roles: scoped.roles.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        isSystem: r.isSystem,
        baseRole: r.baseRole,
        permissionsCount: r.permissions.length,
      })),
      members: scoped.members.map((m) => ({
        id: m.id,
        userId: m.user.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        status: m.status,
        organizationRoleId: m.organizationRoleId,
        roleName:
          m.organizationRole?.name ??
          m.role.charAt(0) + m.role.slice(1).toLowerCase(),
        roleSlug: m.organizationRole?.slug ?? m.role.toLowerCase(),
        jobTitle: m.jobTitle,
        department: m.department,
        onboardingCompletedAt: m.user.onboardingCompletedAt,
        activeSessions: m.user._count.sessions,
        joinedAt: m.createdAt,
      })),
      invitations: scoped.invitations.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
      })),
      payments: scoped.payments.map((p) => ({
        id: p.id,
        reference: p.reference,
        provider: p.provider,
        status: p.status,
        plan: p.plan,
        interval: p.interval,
        amount: p.amount,
        currency: p.currency,
        description: p.description,
        paidAt: p.paidAt,
        periodEnd: p.periodEnd,
        createdAt: p.createdAt,
      })),
      auditLogs: scoped.auditLogs.map((log) => ({
        id: log.id,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        targetLabel: log.targetLabel,
        actorName: log.actor?.name ?? null,
        actorEmail: log.actor?.email ?? null,
        metadata: log.metadata,
        createdAt: log.createdAt,
      })),
    };
  }
  async updateTenant(
    tenantId: string,
    rawInput: UpdatePlatformTenantDto,
    admin: AuthUserDto,
  ): Promise<PlatformTenantDetailDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdatePlatformTenantDto);
    const existing = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Tenant workspace not found');
    }
    const data: Prisma.TenantUpdateInput = {};
    if (input.name !== undefined) {
      if (typeof input.name !== 'string') {
        throw new BadRequestException('Workspace name must be a string');
      }
      const name = input.name.trim();
      if (!name || name.length > 120) {
        throw new BadRequestException(
          'Workspace name must be 1 to 120 characters',
        );
      }
      data.name = name;
    }
    if (input.slug !== undefined) {
      if (typeof input.slug !== 'string') {
        throw new BadRequestException('Tenant slug must be a string');
      }
      const slug = input.slug.trim().toLowerCase();
      if (!slug || !SLUG_PATTERN.test(slug)) {
        throw new BadRequestException(
          'Tenant slug must contain lowercase letters, numbers, and hyphens only',
        );
      }
      data.slug = slug;
    }
    if (input.status !== undefined) {
      if (!VALID_TENANT_STATUSES.has(input.status)) {
        throw new BadRequestException('Invalid workspace status');
      }
      data.status = input.status;
    }
    if (input.defaultLocale !== undefined) {
      if (typeof input.defaultLocale !== 'string') {
        throw new BadRequestException('Default language must be a string');
      }
      const locale = input.defaultLocale.trim().toLowerCase();
      if (!SUPPORTED_LOCALE_SET.has(locale)) {
        throw new BadRequestException(`Unsupported language locale "${locale}"`);
      }
      data.defaultLocale = locale;
    }
    if (input.timezone !== undefined) {
      if (typeof input.timezone !== 'string') {
        throw new BadRequestException('Timezone must be a string');
      }
      const tz = input.timezone.trim();
      if (!isValidTimezone(tz)) {
        throw new BadRequestException(`Invalid IANA timezone "${tz}"`);
      }
      data.timezone = tz;
    }
    if (input.defaultCurrency !== undefined) {
      if (typeof input.defaultCurrency !== 'string') {
        throw new BadRequestException('Currency must be a string');
      }
      const currency = input.defaultCurrency.trim().toUpperCase();
      if (!SUPPORTED_CURRENCY_SET.has(currency)) {
        throw new BadRequestException(`Unsupported currency "${currency}"`);
      }
      data.defaultCurrency = currency;
    }
    const changes = Object.keys(data);
    if (changes.length === 0) {
      return this.getTenantDetail(tenantId);
    }
    try {
      await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
        await tx.tenant.update({ where: { id: tenantId }, data });
        await tx.organizationAuditLog.create({
          data: {
            tenantId,
            actorId: admin.id,
            action: AUDIT_ACTIONS.PLATFORM_ADMIN_TENANT_UPDATED,
            targetType: 'ORGANIZATION',
            targetId: tenantId,
            targetLabel: (data.name as string | undefined) ?? existing.name,
            metadata: {
              platformAdminEmail: admin.email,
              reason:
                typeof input.reason === 'string'
                  ? input.reason.trim() || null
                  : null,
              changes,
              previousStatus: existing.status,
              nextStatus: (data.status as string | undefined) ?? existing.status,
            },
          },
        });
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: `Tenant slug "${input.slug}" is already taken`,
      });
    }
    return this.getTenantDetail(tenantId);
  }
  async overrideTenantPlan(
    tenantId: string,
    rawInput: OverrideTenantPlanDto,
    admin: AuthUserDto,
  ): Promise<PlatformTenantDetailDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as OverrideTenantPlanDto);
    const existing = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Tenant workspace not found');
    }
    const plan = input.plan;
    if (!plan || !VALID_PLANS.has(plan)) {
      throw new BadRequestException(
        'Select a valid plan (FREE, PRO, or ENTERPRISE)',
      );
    }
    const status: BillingSubscriptionStatus =
      input.status ?? (plan === 'FREE' ? 'CANCELED' : 'ACTIVE');
    if (!VALID_SUB_STATUSES.has(status)) {
      throw new BadRequestException('Invalid subscription status');
    }
    if (plan === 'FREE' && status !== 'CANCELED') {
      throw new BadRequestException(
        'FREE plan overrides must use CANCELED subscription status',
      );
    }
    if (plan !== 'FREE' && status === 'CANCELED') {
      throw new BadRequestException(
        'Paid plan overrides cannot use CANCELED status',
      );
    }
    const interval: BillingInterval | null =
      plan === 'FREE'
        ? null
        : input.interval && isBillingInterval(input.interval)
          ? input.interval
          : 'MONTHLY';
    const now = new Date();
    let currentPeriodEnd: Date | null = null;
    if (plan !== 'FREE') {
      if (input.currentPeriodEnd) {
        const parsed = new Date(input.currentPeriodEnd);
        if (Number.isNaN(parsed.getTime())) {
          throw new BadRequestException('Invalid subscription period end date');
        }
        currentPeriodEnd = parsed;
      } else {
        currentPeriodEnd = addInterval(now, interval ?? 'MONTHLY');
      }
    }
    const existingSubscription = await this.tenantDb.withExplicitTenant(
      tenantId,
      (tx) => tx.billingSubscription.findUnique({ where: { tenantId } }),
    );
    if (existingSubscription?.stripeSubscriptionId) {
      if (!getStripeConfig().enabled) {
        throw new BadRequestException(
          'Cancel the active card subscription in Stripe before overriding this workspace plan.',
        );
      }
      await cancelStripeSubscription(existingSubscription.stripeSubscriptionId);
    }
    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      await tx.tenant.update({
        where: { id: tenantId },
        data: { plan },
      });
      await tx.billingSubscription.upsert({
        where: { tenantId },
        create: {
          tenantId,
          plan,
          status,
          provider: plan === 'FREE' ? null : 'BANK',
          interval,
          currentPeriodStart: plan === 'FREE' ? null : now,
          currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(input.cancelAtPeriodEnd),
          stripeSubscriptionId: null,
        },
        update: {
          plan,
          status,
          provider: plan === 'FREE' ? null : 'BANK',
          interval,
          currentPeriodStart: plan === 'FREE' ? null : now,
          currentPeriodEnd,
          cancelAtPeriodEnd: Boolean(input.cancelAtPeriodEnd),
          stripeSubscriptionId: null,
        },
      });
      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_PLAN_OVERRIDDEN,
          targetType: 'ORGANIZATION',
          targetId: tenantId,
          targetLabel: `${plan} (${status})`,
          metadata: {
            platformAdminEmail: admin.email,
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            previousPlan: existing.plan,
            nextPlan: plan,
            status,
            interval,
            currentPeriodEnd: currentPeriodEnd?.toISOString() ?? null,
          },
        },
      });
    });
    return this.getTenantDetail(tenantId);
  }
  async resolveTenantPayment(
    tenantId: string,
    paymentId: string,
    rawInput: ResolveTenantPaymentDto,
    admin: AuthUserDto,
  ): Promise<PlatformTenantDetailDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as ResolveTenantPaymentDto);
    const nextStatus = input.status;
    if (
      !nextStatus ||
      !['PAID', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(nextStatus)
    ) {
      throw new BadRequestException(
        'Status must be PAID, FAILED, CANCELLED, or EXPIRED',
      );
    }
    if (this.billingRepository) {
      const payment = await this.billingRepository.findPayment(
        tenantId,
        paymentId,
      );
      if (!payment) {
        throw new NotFoundException('Billing payment not found');
      }
      if (payment.status !== 'PENDING' && payment.status !== 'AWAITING_REVIEW') {
        throw new ConflictException(
          'This payment has already been finalized. Use Plan Override to adjust the workspace plan.',
        );
      }
      if (payment.provider !== 'BANK') {
        throw new BadRequestException(
          'Only bank transfers can be resolved manually. Card payments confirm automatically.',
        );
      }
      if (nextStatus === 'PAID') {
        if (!isPaidPlan(payment.plan)) {
          throw new BadRequestException(
            'Payment does not correspond to a paid plan',
          );
        }
        await this.billingRepository.activatePayment({
          tenantId,
          paymentId: payment.id,
          plan: payment.plan,
          interval: payment.interval,
          provider: 'BANK',
          actorId: admin.id,
          startAtExistingEnd: true,
          auditAction: AUDIT_ACTIONS.PLATFORM_ADMIN_PAYMENT_RESOLVED,
        });
      } else {
        await this.billingRepository.setPaymentStatus(
          tenantId,
          payment.id,
          nextStatus as BillingPaymentStatus,
          {
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            resolvedBy: admin.email,
          },
          ['PENDING', 'AWAITING_REVIEW'],
        );
        await this.billingRepository.recordAudit({
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_PAYMENT_RESOLVED,
          targetLabel: `${payment.reference} → ${nextStatus}`,
          metadata: {
            platformAdminEmail: admin.email,
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            previousStatus: payment.status,
            nextStatus,
            plan: payment.plan,
            amount: payment.amount,
            currency: payment.currency,
          },
        });
      }
      return this.getTenantDetail(tenantId, admin);
    }
    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${tenantId}))`;
      }
      const payment = await tx.billingPayment.findFirst({
        where: { id: paymentId, tenantId },
      });
      if (!payment) {
        throw new NotFoundException('Billing payment not found');
      }
      if (payment.status !== 'PENDING' && payment.status !== 'AWAITING_REVIEW') {
        throw new ConflictException(
          'This payment has already been finalized. Use Plan Override to adjust the workspace plan.',
        );
      }
      if (payment.provider !== 'BANK') {
        throw new BadRequestException(
          'Only bank transfers can be resolved manually. Card payments confirm automatically.',
        );
      }
      const now = new Date();
      if (nextStatus === 'PAID') {
        if (!isPaidPlan(payment.plan)) {
          throw new BadRequestException(
            'Payment does not correspond to a paid plan',
          );
        }
        const existingSub = await tx.billingSubscription.findUnique({
          where: { tenantId },
        });
        if (
          existingSub &&
          existingSub.plan !== 'FREE' &&
          existingSub.status !== 'CANCELED' &&
          existingSub.currentPeriodEnd &&
          existingSub.currentPeriodEnd.getTime() > now.getTime() &&
          PLAN_ORDER.indexOf(payment.plan) < PLAN_ORDER.indexOf(existingSub.plan)
        ) {
          throw new ConflictException(
            'Cannot apply a lower-tier payment while a higher paid plan is active.',
          );
        }
        const stackFrom =
          existingSub &&
          existingSub.plan === payment.plan &&
          existingSub.status === 'ACTIVE' &&
          existingSub.currentPeriodEnd &&
          existingSub.currentPeriodEnd.getTime() > now.getTime()
            ? existingSub.currentPeriodEnd
            : now;
        const periodEnd = addInterval(stackFrom, payment.interval);
        const claim = await tx.billingPayment.updateMany({
          where: {
            id: payment.id,
            tenantId,
            status: { in: ['PENDING', 'AWAITING_REVIEW'] },
          },
          data: { status: 'PAID', paidAt: now, periodEnd },
        });
        if (claim.count === 0) {
          throw new ConflictException('Payment status changed concurrently.');
        }
        const nextStripeSubId = null;
        await tx.billingSubscription.upsert({
          where: { tenantId },
          create: {
            tenantId,
            plan: payment.plan,
            status: 'ACTIVE',
            provider: payment.provider,
            interval: payment.interval,
            currentPeriodStart: stackFrom,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: false,
            stripeSubscriptionId: nextStripeSubId,
          },
          update: {
            plan: payment.plan,
            status: 'ACTIVE',
            provider: payment.provider,
            interval: payment.interval,
            currentPeriodStart: stackFrom,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: false,
            stripeSubscriptionId: nextStripeSubId,
          },
        });
        await tx.tenant.update({
          where: { id: tenantId },
          data: { plan: payment.plan },
        });
      } else {
        const claim = await tx.billingPayment.updateMany({
          where: {
            id: payment.id,
            tenantId,
            status: { in: ['PENDING', 'AWAITING_REVIEW'] },
          },
          data: { status: nextStatus },
        });
        if (claim.count === 0) {
          throw new ConflictException('Payment status changed concurrently.');
        }
      }
      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_PAYMENT_RESOLVED,
          targetType: 'ORGANIZATION',
          targetId: payment.id,
          targetLabel: `${payment.reference} → ${nextStatus}`,
          metadata: {
            platformAdminEmail: admin.email,
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            previousStatus: payment.status,
            nextStatus,
            plan: payment.plan,
            amount: payment.amount,
            currency: payment.currency,
          },
        },
      });
    });
    return this.getTenantDetail(tenantId, admin);
  }
  async runTenantRepairs(
    tenantId: string,
    rawInput: RunTenantRepairsDto,
    admin: AuthUserDto,
  ): Promise<TenantRepairResultDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as RunTenantRepairsDto);
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, plan: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }
    const rawActions = Array.isArray(input.actions) ? input.actions : undefined;
    const actions: RepairActionKey[] =
      rawActions && rawActions.length > 0
        ? rawActions.filter((a): a is RepairActionKey =>
            typeof a === 'string' && VALID_REPAIR_SET.has(a),
          )
        : [...ALL_REPAIR_ACTIONS];
    if (actions.length === 0) {
      throw new BadRequestException('Select at least one valid repair action');
    }
    const reassignOrphanedToUserId =
      typeof input.reassignOrphanedToUserId === 'string'
        ? input.reassignOrphanedToUserId.trim() || null
        : null;
    const reason =
      typeof input.reason === 'string' ? input.reason.trim() || null : null;
    return this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      const repaired: TenantRepairResultDto['repaired'] = [];
      for (const action of actions) {
        const result = await runTenantRepairAction(tx, tenantId, action, {
          reassignOrphanedToUserId,
        });
        repaired.push({ action, ...result });
      }
      const refreshedTenant = await tx.tenant.findUnique({
        where: { id: tenantId },
        select: { plan: true },
      });
      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_DATA_REPAIRED,
          targetType: 'ORGANIZATION',
          targetId: tenantId,
          targetLabel: actions.join(', '),
          metadata: {
            platformAdminEmail: admin.email,
            reason,
            repaired,
          },
        },
      });
      const diagnosticsAfter = await inspectTenantDiagnostics(
        tx,
        tenantId,
        refreshedTenant?.plan ?? tenant.plan,
      );
      return {
        tenantId,
        repaired,
        diagnosticsAfter,
      };
    });
  }
}
import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { readSessionToken } from '../auth/session.util.js';
import { SessionService } from '../auth/session.service.js';
import {
  STRIPE_PAST_DUE_GRACE_MS,
  getStripeConfig,
  isStripePastDueExpired,
} from '../billing/billing.config.js';
import { cancelStripeSubscription } from '../billing/providers/stripe.provider.js';
import { PrismaService } from '../database/prisma.service.js';
import type { TenantAwareRequest } from './current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from './public-tenant.decorator.js';
import {
  type ActiveTenant,
  TenantContextService,
} from './tenant-context.service.js';

export const TENANT_ID_HEADER = 'x-tenant-id';
export const TENANT_SLUG_HEADER = 'x-tenant-slug';

@Injectable()
export class TenantGuard implements CanActivate {
  private readonly logger = new Logger(TenantGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
    @Optional() private readonly sessionService?: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    if (this.sessionService) {
      const token = readSessionToken(request.headers);
      if (!token) {
        throw new UnauthorizedException('Sign in required');
      }
      await this.sessionService.resolveToken(token);
    }
    const rawTenantId = this.readHeader(request, TENANT_ID_HEADER);
    const rawTenantSlug = this.readHeader(request, TENANT_SLUG_HEADER);

    if (!rawTenantId && !rawTenantSlug) {
      throw new BadRequestException(
        `Missing tenant identifier. Provide "${TENANT_ID_HEADER}" or "${TENANT_SLUG_HEADER}" header.`,
      );
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: rawTenantId ? { id: rawTenantId } : { slug: rawTenantSlug },
      select: {
        id: true,
        slug: true,
        name: true,
        status: true,
        plan: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }

    if (tenant.status !== 'ACTIVE') {
      throw new ForbiddenException('Tenant workspace is suspended');
    }

    let effectivePlan = tenant.plan ?? 'FREE';
    if (effectivePlan !== 'FREE') {
      const sub = await this.loadBillingSubscription(tenant.id);
      const nowMs = Date.now();
      const isNonStripe = Boolean(
        sub && (sub.provider !== 'STRIPE' || !sub.stripeSubscriptionId),
      );
      const isExpiredNonStripe = Boolean(
        sub &&
          isNonStripe &&
          sub.currentPeriodEnd &&
          sub.currentPeriodEnd.getTime() <= nowMs,
      );
      const isCanceledSub = Boolean(sub && sub.status === 'CANCELED');
      const isExpiredPastDueStripe = Boolean(
        sub &&
          sub.provider === 'STRIPE' &&
          sub.stripeSubscriptionId &&
          sub.status === 'PAST_DUE' &&
          isStripePastDueExpired(sub),
      );
      if (isExpiredNonStripe || isCanceledSub || isExpiredPastDueStripe) {
        const stripeSubIdToCancel = await this.expireStalePlan(tenant.id);
        if (stripeSubIdToCancel && getStripeConfig().enabled) {
          try {
            await cancelStripeSubscription(stripeSubIdToCancel);
          } catch (error) {
            this.logger.error(
              `Failed to cancel Stripe subscription for tenant ${tenant.id} after expiring local access`,
              error instanceof Error ? error.stack : undefined,
            );
          }
        }
        const refreshed = await this.prisma.tenant.findUnique({
          where: { id: tenant.id },
          select: { plan: true },
        });
        effectivePlan = refreshed?.plan ?? 'FREE';
      }
    }

    const activeTenant: ActiveTenant = {
      tenantId: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      plan: effectivePlan,
    };

    request.tenant = activeTenant;
    this.tenantContext.set(activeTenant);
    return true;
  }

  private async loadBillingSubscription(tenantId: string) {
    if (typeof this.prisma.$transaction !== 'function') return null;
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
        return tx.billingSubscription.findUnique({
          where: { tenantId },
          select: {
            plan: true,
            status: true,
            provider: true,
            currentPeriodStart: true,
            currentPeriodEnd: true,
            stripeSubscriptionId: true,
          },
        });
      });
    } catch (error) {
      this.logger.error(
        `Failed to inspect billing subscription for tenant ${tenantId}`,
        error instanceof Error ? error.stack : undefined,
      );
      return null;
    }
  }

  private async expireStalePlan(tenantId: string): Promise<string | null> {
    if (typeof this.prisma.$transaction !== 'function') return null;
    const now = new Date();
    const graceCutoff = new Date(now.getTime() - STRIPE_PAST_DUE_GRACE_MS);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
        if (typeof tx.$executeRaw === 'function') {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${tenantId}))`;
        }
        const before = await tx.billingSubscription.findUnique({
          where: { tenantId },
          select: { stripeSubscriptionId: true, status: true },
        });
        const updated = await tx.billingSubscription.updateMany({
          where: {
            tenantId,
            plan: { not: 'FREE' },
            OR: [
              { status: 'CANCELED' },
              {
                provider: { not: 'STRIPE' },
                currentPeriodEnd: { lte: now },
              },
              {
                stripeSubscriptionId: null,
                currentPeriodEnd: { lte: now },
              },
              {
                provider: 'STRIPE',
                stripeSubscriptionId: { not: null },
                status: 'PAST_DUE',
                currentPeriodStart: { lte: graceCutoff },
              },
              {
                provider: 'STRIPE',
                stripeSubscriptionId: { not: null },
                status: 'PAST_DUE',
                currentPeriodStart: null,
                currentPeriodEnd: { lte: graceCutoff },
              },
            ],
          },
          data: {
            plan: 'FREE',
            status: 'CANCELED',
            cancelAtPeriodEnd: false,
            stripeSubscriptionId: null,
          },
        });

        let shouldReconcile = updated.count > 0;
        if (!shouldReconcile) {
          const currentSub = await tx.billingSubscription.findUnique({
            where: { tenantId },
            select: { plan: true, status: true },
          });
          if (
            !currentSub ||
            (currentSub.plan === 'FREE' && currentSub.status === 'CANCELED')
          ) {
            const tenantRow = await tx.tenant.findUnique({
              where: { id: tenantId },
              select: { plan: true },
            });
            shouldReconcile = Boolean(tenantRow && tenantRow.plan !== 'FREE');
          }
        }
        if (!shouldReconcile) {
          return null;
        }

        await tx.tenant.update({
          where: { id: tenantId },
          data: { plan: 'FREE' },
        });
        await tx.organizationAuditLog.create({
          data: {
            tenantId,
            actorId: null,
            action: 'BILLING_PLAN_CHANGED',
            targetType: 'ORGANIZATION',
            targetId: tenantId,
            targetLabel: 'Starter plan',
            metadata: { reason: 'period_ended' },
          },
        });
        if (
          updated.count > 0 &&
          before?.stripeSubscriptionId &&
          before.status !== 'CANCELED'
        ) {
          return before.stripeSubscriptionId;
        }
        return null;
      });
    } catch (error) {
      this.logger.error(
        `Failed to expire stale plan for tenant ${tenantId}`,
        error instanceof Error ? error.stack : undefined,
      );
      return null;
    }
  }

  private readHeader(
    request: TenantAwareRequest,
    name: string,
  ): string | undefined {
    const value = request.headers[name];
    const normalized = Array.isArray(value) ? value[0] : value;
    const trimmed = normalized?.trim();
    return trimmed ? trimmed : undefined;
  }
}

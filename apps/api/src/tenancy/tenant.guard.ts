import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { STRIPE_PAST_DUE_GRACE_MS } from '../billing/billing.config.js';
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
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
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
        billingSubscription: {
          select: {
            plan: true,
            status: true,
            currentPeriodEnd: true,
            stripeSubscriptionId: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }

    if (tenant.status !== 'ACTIVE') {
      throw new ForbiddenException('Tenant workspace is suspended');
    }

    let effectivePlan = tenant.plan ?? 'FREE';
    const sub = tenant.billingSubscription;
    const nowMs = Date.now();
    const isExpiredNonStripe =
      Boolean(sub && !sub.stripeSubscriptionId && sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() <= nowMs);
    const isCanceledSub = Boolean(sub && sub.status === 'CANCELED');
    const isExpiredPastDueStripe = Boolean(
      sub &&
        sub.stripeSubscriptionId &&
        sub.status === 'PAST_DUE' &&
        sub.currentPeriodEnd &&
        sub.currentPeriodEnd.getTime() + STRIPE_PAST_DUE_GRACE_MS <= nowMs,
    );
    if (
      effectivePlan !== 'FREE' &&
      (isExpiredNonStripe || isCanceledSub || isExpiredPastDueStripe)
    ) {
      effectivePlan = 'FREE';
      await this.expireStalePlan(tenant.id);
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

  private async expireStalePlan(tenantId: string): Promise<void> {
    if (typeof this.prisma.$transaction !== 'function') return;
    await this.prisma
      .$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
        await tx.billingSubscription.updateMany({
          where: {
            tenantId,
            plan: { not: 'FREE' },
            OR: [
              { status: 'CANCELED' },
              {
                stripeSubscriptionId: null,
                currentPeriodEnd: { lte: new Date() },
              },
              {
                stripeSubscriptionId: { not: null },
                status: 'PAST_DUE',
                currentPeriodEnd: {
                  lte: new Date(Date.now() - STRIPE_PAST_DUE_GRACE_MS),
                },
              },
            ],
          },
          data: { plan: 'FREE', status: 'CANCELED', cancelAtPeriodEnd: false },
        });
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
      })
      .catch(() => undefined);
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

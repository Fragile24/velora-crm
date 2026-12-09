import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type {
  BillingEvent,
  BillingInterval,
  BillingPayment,
  BillingPaymentStatus,
  BillingProvider,
  BillingSubscription,
  BillingSubscriptionStatus,
  Prisma,
  TenantPlan,
} from '../generated/prisma/client.js';
import { addInterval, type PaidPlan } from './billing.constants.js';

export interface CreatePaymentInput {
  reference: string;
  provider: BillingProvider;
  plan: PaidPlan;
  interval: BillingInterval;
  amount: number;
  currency: string;
  description: string | null;
  createdById: string | null;
}

export interface ActivatePaymentInput {
  tenantId: string;
  paymentId: string;
  plan: PaidPlan;
  interval: BillingInterval;
  provider: BillingProvider;
  providerRef?: string | null;
  providerRequestId?: string | null;
  actorId?: string | null;
  startAtExistingEnd?: boolean;
  auditAction: string;
  stripe?: {
    status?: BillingSubscriptionStatus;
    customerId?: string | null;
    subscriptionId?: string | null;
    currentPeriodStart?: Date | null;
    currentPeriodEnd?: Date | null;
    cancelAtPeriodEnd?: boolean;
  };
}

export interface StripeSubscriptionSyncInput {
  tenantId: string;
  plan: PaidPlan;
  interval: BillingInterval;
  status: BillingSubscriptionStatus;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  downgrade: boolean;
}

export interface EventInput {
  provider: BillingProvider;
  eventId: string;
  type: string;
  tenantId: string | null;
  payload: Prisma.InputJsonValue;
}

@Injectable()
export class BillingRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantDbService,
  ) {}

  getTenant(tenantId: string) {
    return this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { plan: true, status: true },
    });
  }

  findSubscription(tenantId: string) {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingSubscription.findUnique({
        where: { tenantId: activeTenantId },
      }),
    );
  }

  listPayments(tenantId: string, take = 25) {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingPayment.findMany({
        where: { tenantId: activeTenantId },
        orderBy: { createdAt: 'desc' },
        take,
      }),
    );
  }

  async createPayment(
    tenantId: string,
    input: CreatePaymentInput,
  ): Promise<BillingPayment> {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingPayment.create({
        data: {
          tenantId: activeTenantId,
          reference: input.reference,
          provider: input.provider,
          plan: input.plan,
          interval: input.interval,
          amount: input.amount,
          currency: input.currency,
          description: input.description,
          createdById: input.createdById,
        },
      }),
    );
  }

  findPayment(tenantId: string, paymentId: string) {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingPayment.findFirst({
        where: { id: paymentId, tenantId: activeTenantId },
      }),
    );
  }

  findPaymentByProviderRef(
    tenantId: string,
    provider: BillingProvider,
    providerRef: string,
  ) {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingPayment.findFirst({
        where: { tenantId: activeTenantId, provider, providerRef },
      }),
    );
  }

  async updatePaymentDetails(
    tenantId: string,
    paymentId: string,
    data: {
      providerRef?: string | null;
      providerRequestId?: string | null;
      checkoutUrl?: string | null;
      metadata?: Prisma.InputJsonValue;
      status?: BillingPaymentStatus;
    },
  ): Promise<BillingPayment> {
    return this.tenantDb.withExplicitTenant(
      tenantId,
      async (tx, activeTenantId) => {
        const result = await tx.billingPayment.updateMany({
          where: { id: paymentId, tenantId: activeTenantId },
          data,
        });
        if (result.count === 0) {
          throw new NotFoundException('Payment not found');
        }
        return tx.billingPayment.findFirstOrThrow({
          where: { id: paymentId, tenantId: activeTenantId },
        });
      },
    );
  }

  setPaymentStatus(
    tenantId: string,
    paymentId: string,
    status: BillingPaymentStatus,
    metadata?: Prisma.InputJsonValue,
  ) {
    return this.updatePaymentDetails(tenantId, paymentId, {
      status,
      ...(metadata === undefined ? {} : { metadata }),
    });
  }

  async activatePayment(
    input: ActivatePaymentInput,
  ): Promise<{ payment: BillingPayment; subscription: BillingSubscription }> {
    return this.tenantDb.withExplicitTenant(
      input.tenantId,
      async (tx, tenantId) => {
        const payment = await tx.billingPayment.findFirst({
          where: { id: input.paymentId, tenantId },
        });
        if (!payment) throw new NotFoundException('Payment not found');

        const existing = await tx.billingSubscription.findUnique({
          where: { tenantId },
        });

        if (payment.status === 'PAID' && existing) {
          return { payment, subscription: existing };
        }

        const now = new Date();
        const existingEnd =
          input.startAtExistingEnd &&
          existing?.currentPeriodEnd &&
          existing.currentPeriodEnd.getTime() > now.getTime()
            ? existing.currentPeriodEnd
            : null;
        const periodStart =
          input.stripe?.currentPeriodStart ?? existingEnd ?? now;
        const periodEnd =
          input.stripe?.currentPeriodEnd ??
          addInterval(periodStart, input.interval);
        const status = input.stripe?.status ?? 'ACTIVE';

        // Claim the payment atomically so two admins (or a webhook retry)
        // cannot activate the same payment twice.
        const claim = await tx.billingPayment.updateMany({
          where: { id: payment.id, tenantId, status: { not: 'PAID' } },
          data: {
            status: 'PAID',
            paidAt: now,
            periodEnd,
            ...(input.providerRef
              ? { providerRef: input.providerRef }
              : {}),
            ...(input.providerRequestId
              ? { providerRequestId: input.providerRequestId }
              : {}),
          },
        });

        if (claim.count === 0 && existing) {
          return {
            payment: await tx.billingPayment.findFirstOrThrow({
              where: { id: payment.id, tenantId },
            }),
            subscription: existing,
          };
        }

        const subscription = await tx.billingSubscription.upsert({
          where: { tenantId },
          create: {
            tenantId,
            plan: input.plan,
            status,
            provider: input.provider,
            interval: input.interval,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: input.stripe?.cancelAtPeriodEnd ?? false,
            stripeCustomerId: input.stripe?.customerId ?? null,
            stripeSubscriptionId: input.stripe?.subscriptionId ?? null,
          },
          update: {
            plan: input.plan,
            status,
            provider: input.provider,
            interval: input.interval,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: input.stripe?.cancelAtPeriodEnd ?? false,
            ...(input.stripe?.customerId
              ? { stripeCustomerId: input.stripe.customerId }
              : {}),
            ...(input.stripe?.subscriptionId
              ? { stripeSubscriptionId: input.stripe.subscriptionId }
              : {}),
          },
        });

        await tx.tenant.update({
          where: { id: tenantId },
          data: { plan: input.plan },
        });

        await tx.organizationAuditLog.create({
          data: {
            tenantId,
            actorId: input.actorId ?? null,
            action: input.auditAction,
            targetType: 'ORGANIZATION',
            targetId: tenantId,
            targetLabel: `${input.plan} plan`,
            metadata: {
              provider: input.provider,
              interval: input.interval,
              paymentId: payment.id,
              reference: payment.reference,
              amount: payment.amount,
              currency: payment.currency,
              periodEnd: periodEnd.toISOString(),
            },
          },
        });

        return {
          payment: await tx.billingPayment.findFirstOrThrow({
            where: { id: payment.id, tenantId },
          }),
          subscription,
        };
      },
    );
  }

  async syncStripeSubscription(
    input: StripeSubscriptionSyncInput,
  ): Promise<BillingSubscription> {
    return this.tenantDb.withExplicitTenant(
      input.tenantId,
      async (tx, tenantId) => {
        const existing = await tx.billingSubscription.findUnique({
          where: { tenantId },
        });
        const nextPlan: TenantPlan = input.downgrade ? 'FREE' : input.plan;
        const subscription = await tx.billingSubscription.upsert({
          where: { tenantId },
          create: {
            tenantId,
            plan: nextPlan,
            status: input.status,
            provider: 'STRIPE',
            interval: input.interval,
            currentPeriodStart: input.currentPeriodStart,
            currentPeriodEnd: input.currentPeriodEnd,
            cancelAtPeriodEnd: input.cancelAtPeriodEnd,
            stripeCustomerId: input.stripeCustomerId,
            stripeSubscriptionId: input.stripeSubscriptionId,
          },
          update: {
            plan: nextPlan,
            status: input.status,
            provider: 'STRIPE',
            interval: input.interval,
            currentPeriodStart: input.currentPeriodStart,
            currentPeriodEnd: input.currentPeriodEnd,
            cancelAtPeriodEnd: input.cancelAtPeriodEnd,
            ...(input.stripeCustomerId
              ? { stripeCustomerId: input.stripeCustomerId }
              : {}),
            ...(input.stripeSubscriptionId
              ? { stripeSubscriptionId: input.stripeSubscriptionId }
              : {}),
          },
        });

        const changedPlan = !existing || existing.plan !== nextPlan;
        if (changedPlan) {
          await tx.tenant.update({
            where: { id: tenantId },
            data: { plan: nextPlan },
          });
          await tx.organizationAuditLog.create({
            data: {
              tenantId,
              actorId: null,
              action: 'BILLING_PLAN_CHANGED',
              targetType: 'ORGANIZATION',
              targetId: tenantId,
              targetLabel: `${nextPlan} plan`,
              metadata: {
                provider: 'STRIPE',
                subscriptionId: input.stripeSubscriptionId,
                status: input.status,
              },
            },
          });
        }

        return subscription;
      },
    );
  }

  async setCancelAtPeriodEnd(
    tenantId: string,
    cancelAtPeriodEnd: boolean,
    actorId: string | null,
    auditAction: string,
  ): Promise<BillingSubscription> {
    return this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      const subscription = await tx.billingSubscription.update({
        where: { tenantId: activeId },
        data: { cancelAtPeriodEnd },
      });
      await tx.organizationAuditLog.create({
        data: {
          tenantId: activeId,
          actorId,
          action: auditAction,
          targetType: 'ORGANIZATION',
          targetId: activeId,
          targetLabel: `${subscription.plan} plan`,
          metadata: { cancelAtPeriodEnd },
        },
      });
      return subscription;
    });
  }

  async expireIfNeeded(
    tenantId: string,
    subscription: BillingSubscription | null,
  ): Promise<BillingSubscription | null> {
    if (!subscription || subscription.plan === 'FREE') return subscription;
    if (subscription.stripeSubscriptionId) return subscription;
    const end = subscription.currentPeriodEnd;
    if (!end || end.getTime() > Date.now()) return subscription;

    return this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      const updated = await tx.billingSubscription.update({
        where: { tenantId: activeId },
        data: { plan: 'FREE', status: 'CANCELED', cancelAtPeriodEnd: false },
      });
      await tx.tenant.update({
        where: { id: activeId },
        data: { plan: 'FREE' },
      });
      await tx.organizationAuditLog.create({
        data: {
          tenantId: activeId,
          actorId: null,
          action: 'BILLING_PLAN_CHANGED',
          targetType: 'ORGANIZATION',
          targetId: activeId,
          targetLabel: 'Free plan',
          metadata: { reason: 'period_ended' },
        },
      });
      return updated;
    });
  }

  async recordAudit(input: {
    tenantId: string;
    actorId: string | null;
    action: string;
    targetLabel: string;
    metadata?: Prisma.InputJsonValue;
  }): Promise<void> {
    await this.tenantDb.withExplicitTenant(
      input.tenantId,
      async (tx, tenantId) => {
        await tx.organizationAuditLog.create({
          data: {
            tenantId,
            actorId: input.actorId,
            action: input.action,
            targetType: 'ORGANIZATION',
            targetId: tenantId,
            targetLabel: input.targetLabel,
            metadata: input.metadata,
          },
        });
      },
    );
  }

  async beginEvent(input: EventInput): Promise<{
    event: BillingEvent;
    isNew: boolean;
  }> {
    try {
      const event = await this.prisma.billingEvent.create({
        data: {
          provider: input.provider,
          eventId: input.eventId,
          type: input.type,
          tenantId: input.tenantId,
          payload: input.payload,
        },
      });
      return { event, isNew: true };
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'P2002') throw error;
      const event = await this.prisma.billingEvent.findUnique({
        where: {
          provider_eventId: {
            provider: input.provider,
            eventId: input.eventId,
          },
        },
      });
      if (!event) throw error;
      return { event, isNew: false };
    }
  }

  async markEventProcessed(eventId: string): Promise<void> {
    await this.prisma.billingEvent.update({
      where: { id: eventId },
      data: { processedAt: new Date(), error: null },
    });
  }

  async markEventFailed(eventId: string, message: string): Promise<void> {
    await this.prisma.billingEvent.update({
      where: { id: eventId },
      data: { error: message.slice(0, 2_000) },
    });
  }
}

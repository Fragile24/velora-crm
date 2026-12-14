import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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
import { STRIPE_PAST_DUE_GRACE_MS } from './billing.config.js';
import { addInterval, getPlanLabel, type PaidPlan } from './billing.constants.js';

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

  countOpenBankPayments(tenantId: string): Promise<number> {
    return this.tenantDb.withExplicitTenant(tenantId, (tx, activeTenantId) =>
      tx.billingPayment.count({
        where: {
          tenantId: activeTenantId,
          provider: 'BANK',
          status: { in: ['PENDING', 'AWAITING_REVIEW'] },
        },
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
        // Only stack onto the existing billing period when renewing the SAME plan,
        // so paying for 1 month of Scale cannot inherit 12 months of Growth time.
        const existingEnd =
          input.startAtExistingEnd &&
          existing?.plan === input.plan &&
          existing.currentPeriodEnd &&
          existing.currentPeriodEnd.getTime() > now.getTime()
            ? existing.currentPeriodEnd
            : null;
        const periodStart =
          input.stripe?.currentPeriodStart ?? existingEnd ?? now;
        const periodEnd =
          input.stripe?.currentPeriodEnd ??
          addInterval(periodStart, input.interval);
        const status = input.stripe?.status ?? 'ACTIVE';

        // Claim the payment atomically from an eligible open state only so
        // cancelled/expired/failed payments or racing retries cannot activate it.
        const claim = await tx.billingPayment.updateMany({
          where: {
            id: payment.id,
            tenantId,
            status: { in: ['PENDING', 'AWAITING_REVIEW'] },
          },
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

        if (claim.count === 0) {
          const latestPayment = await tx.billingPayment.findFirstOrThrow({
            where: { id: payment.id, tenantId },
          });
          const latestSub = await tx.billingSubscription.findUnique({
            where: { tenantId },
          });
          if (latestPayment.status === 'PAID' && latestSub) {
            return { payment: latestPayment, subscription: latestSub };
          }
          throw new ConflictException(
            'This payment is no longer eligible for activation.',
          );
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
            targetLabel: `${getPlanLabel(input.plan)} plan`,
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
              targetLabel: `${getPlanLabel(nextPlan)} plan`,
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
          targetLabel: `${getPlanLabel(subscription.plan)} plan`,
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

    const nowMs = Date.now();
    const end = subscription.currentPeriodEnd;
    const isCanceled = subscription.status === 'CANCELED';
    const isNonStripeExpired =
      !subscription.stripeSubscriptionId && Boolean(end && end.getTime() <= nowMs);
    const isStripePastDueExpired =
      Boolean(subscription.stripeSubscriptionId) &&
      subscription.status === 'PAST_DUE' &&
      Boolean(end && end.getTime() + STRIPE_PAST_DUE_GRACE_MS <= nowMs);

    if (!isCanceled && !isNonStripeExpired && !isStripePastDueExpired) {
      return subscription;
    }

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
          targetLabel: `${getPlanLabel('FREE')} plan`,
          metadata: {
            reason: isStripePastDueExpired
              ? 'stripe_past_due_expired'
              : isCanceled
                ? 'subscription_canceled'
                : 'period_ended',
          },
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

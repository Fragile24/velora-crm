import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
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
import {
  MAX_OPEN_BANK_PAYMENTS,
  STRIPE_PAST_DUE_GRACE_MS,
  getStripeConfig,
  isStripePastDueExpired,
} from './billing.config.js';
import { cancelStripeSubscription } from './providers/stripe.provider.js';
import {
  PLAN_ORDER,
  addInterval,
  getPlanLabel,
  type PaidPlan,
} from './billing.constants.js';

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
  onCancelStripeSubscription?: (subscriptionId: string) => void;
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
  isCreated?: boolean;
  shouldCancelInStripe?: boolean;
  onCancelStripeSubscription?: (subscriptionId: string) => void;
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
  private readonly logger = new Logger(BillingRepository.name);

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
    maxOpenBankPayments: number = MAX_OPEN_BANK_PAYMENTS,
  ): Promise<BillingPayment> {
    return this.tenantDb.withExplicitTenant(
      tenantId,
      async (tx, activeTenantId) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${activeTenantId}))`;
        const [openRedirects, openBank] = await Promise.all([
          tx.billingPayment.count({
            where: {
              tenantId: activeTenantId,
              provider: 'STRIPE',
              status: { in: ['PENDING', 'AWAITING_REVIEW'] },
            },
          }),
          tx.billingPayment.count({
            where: {
              tenantId: activeTenantId,
              provider: 'BANK',
              status: { in: ['PENDING', 'AWAITING_REVIEW'] },
            },
          }),
        ]);
        if (input.provider === 'BANK') {
          if (openRedirects > 0) {
            throw new ConflictException(
              'You already have a checkout in progress. Complete or wait for it to expire before starting another payment.',
            );
          }
          if (openBank >= maxOpenBankPayments) {
            throw new ConflictException(
              'You already have pending bank transfers awaiting review. Wait for review or complete an existing request first.',
            );
          }
        } else if (openRedirects > 0 || openBank > 0) {
          throw new ConflictException(
            'You already have a checkout in progress. Complete or wait for it to expire before starting another payment.',
          );
        }
        return tx.billingPayment.create({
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
        });
      },
    );
  }

  private async withTenantTx<T>(
    tenantId: string,
    fn: (tx: Prisma.TransactionClient, activeTenantId: string) => Promise<T>,
    tx?: Prisma.TransactionClient,
  ): Promise<T> {
    if (tx) {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
      return fn(tx, tenantId);
    }
    return this.tenantDb.withExplicitTenant(tenantId, fn);
  }

  findPayment(
    tenantId: string,
    paymentId: string,
    tx?: Prisma.TransactionClient,
  ) {
    return this.withTenantTx(
      tenantId,
      (client, activeTenantId) =>
        client.billingPayment.findFirst({
          where: { id: paymentId, tenantId: activeTenantId },
        }),
      tx,
    );
  }

  findPaymentByProviderRef(
    tenantId: string,
    provider: BillingProvider,
    providerRef: string,
    tx?: Prisma.TransactionClient,
  ) {
    return this.withTenantTx(
      tenantId,
      (client, activeTenantId) =>
        client.billingPayment.findFirst({
          where: { tenantId: activeTenantId, provider, providerRef },
        }),
      tx,
    );
  }

  /**
   * Resolves a bank payment by its transfer memo reference without guessing a
   * tenant first. The SECURITY DEFINER SQL function exposes only the payment
   * id and tenant id for an exact bank reference match.
   */
  async resolveBankPaymentReference(
    reference: string,
    tx?: Prisma.TransactionClient,
  ): Promise<{ paymentId: string; tenantId: string } | null> {
    const client = tx ?? this.prisma;
    const rows = await client.$queryRaw<
      Array<{ payment_id: string; tenant_id: string }>
    >`SELECT * FROM billing_resolve_payment_reference(${reference}) LIMIT 1`;
    const row = rows[0];
    if (!row) return null;
    return { paymentId: row.payment_id, tenantId: row.tenant_id };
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
    expectedStatuses?: BillingPaymentStatus[],
    tx?: Prisma.TransactionClient,
  ): Promise<BillingPayment> {
    return this.withTenantTx(
      tenantId,
      async (client, activeTenantId) => {
        const existing = await client.billingPayment.findFirst({
          where: { id: paymentId, tenantId: activeTenantId },
        });
        if (!existing) {
          throw new NotFoundException('Payment not found');
        }

        const mergedMetadata =
          metadata !== undefined &&
          metadata !== null &&
          typeof metadata === 'object' &&
          !Array.isArray(metadata) &&
          existing.metadata &&
          typeof existing.metadata === 'object' &&
          !Array.isArray(existing.metadata)
            ? ({
                ...(existing.metadata as Record<string, unknown>),
                ...(metadata as Record<string, unknown>),
              } as Prisma.InputJsonValue)
            : metadata;

        if (typeof client.$executeRaw === 'function') {
          await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${activeTenantId}))`;
        }

        const result = await client.billingPayment.updateMany({
          where: {
            id: paymentId,
            tenantId: activeTenantId,
            ...(expectedStatuses && expectedStatuses.length > 0
              ? { status: { in: expectedStatuses } }
              : {}),
          },
          data: {
            status,
            ...(mergedMetadata === undefined
              ? {}
              : { metadata: mergedMetadata }),
          },
        });
        if (result.count === 0) {
          throw new ConflictException(
            'Payment status has already changed and could not be updated.',
          );
        }
        return client.billingPayment.findFirstOrThrow({
          where: { id: paymentId, tenantId: activeTenantId },
        });
      },
      tx,
    );
  }

  async activatePayment(
    input: ActivatePaymentInput,
    tx?: Prisma.TransactionClient,
  ): Promise<{ payment: BillingPayment; subscription: BillingSubscription }> {
    let stripeSubIdToCancel: string | null = null;
    const outcome = await this.withTenantTx(
      input.tenantId,
      async (client, tenantId) => {
        await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${tenantId}))`;
        const payment = await client.billingPayment.findFirst({
          where: { id: input.paymentId, tenantId },
        });
        if (!payment) throw new NotFoundException('Payment not found');

        const existing = await client.billingSubscription.findUnique({
          where: { tenantId },
        });

        if (payment.status === 'PAID' && existing) {
          return { payment, subscription: existing };
        }

        const now = new Date();
        if (
          existing &&
          existing.plan !== 'FREE' &&
          existing.status !== 'CANCELED' &&
          existing.currentPeriodEnd &&
          existing.currentPeriodEnd.getTime() > now.getTime() &&
          PLAN_ORDER.indexOf(input.plan) < PLAN_ORDER.indexOf(existing.plan)
        ) {
          throw new ConflictException(
            'Cannot activate a lower tier while a higher paid plan is still active.',
          );
        }

        // Only stack onto the existing billing period when renewing the SAME plan
        // and when the prior subscription is still ACTIVE (never onto PAST_DUE/CANCELED time).
        const existingEnd =
          input.startAtExistingEnd &&
          existing?.plan === input.plan &&
          existing.status === 'ACTIVE' &&
          existing.currentPeriodEnd &&
          existing.currentPeriodEnd.getTime() > now.getTime()
            ? existing.currentPeriodEnd
            : null;
        const sameStripeSubscription = Boolean(
          input.provider === 'STRIPE' &&
            existing?.provider === 'STRIPE' &&
            existing.stripeSubscriptionId &&
            (!input.stripe?.subscriptionId ||
              input.stripe.subscriptionId === existing.stripeSubscriptionId),
        );
        const periodStart =
          input.stripe?.currentPeriodStart ??
          (sameStripeSubscription ? existing?.currentPeriodStart : null) ??
          (existingEnd ? (existing?.currentPeriodStart ?? now) : now);
        const periodEnd =
          input.stripe?.currentPeriodEnd ??
          (sameStripeSubscription ? existing?.currentPeriodEnd : null) ??
          addInterval(existingEnd ?? periodStart, input.interval);
        const status = input.stripe?.status ?? 'ACTIVE';

        // Claim the payment atomically from an eligible open state only so
        // cancelled/expired/failed payments or racing retries cannot activate it.
        const claim = await client.billingPayment.updateMany({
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
          const latestPayment = await client.billingPayment.findFirstOrThrow({
            where: { id: payment.id, tenantId },
          });
          const latestSub = await client.billingSubscription.findUnique({
            where: { tenantId },
          });
          if (latestPayment.status === 'PAID' && latestSub) {
            return { payment: latestPayment, subscription: latestSub };
          }
          throw new ConflictException(
            'This payment is no longer eligible for activation.',
          );
        }

        const nextStripeSubId =
          input.provider === 'STRIPE'
            ? (input.stripe?.subscriptionId ??
              existing?.stripeSubscriptionId ??
              null)
            : null;

        if (
          existing?.stripeSubscriptionId &&
          nextStripeSubId !== existing.stripeSubscriptionId
        ) {
          stripeSubIdToCancel = existing.stripeSubscriptionId;
        }

        const subscription = await client.billingSubscription.upsert({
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
            stripeSubscriptionId: nextStripeSubId,
          },
          update: {
            plan: input.plan,
            status,
            provider: input.provider,
            interval: input.interval,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: input.stripe?.cancelAtPeriodEnd ?? false,
            stripeSubscriptionId: nextStripeSubId,
            ...(input.stripe?.customerId
              ? { stripeCustomerId: input.stripe.customerId }
              : {}),
          },
        });

        await client.tenant.update({
          where: { id: tenantId },
          data: { plan: input.plan },
        });

        await client.organizationAuditLog.create({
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
          payment: await client.billingPayment.findFirstOrThrow({
            where: { id: payment.id, tenantId },
          }),
          subscription,
        };
      },
      tx,
    );

    if (stripeSubIdToCancel) {
      if (input.onCancelStripeSubscription) {
        input.onCancelStripeSubscription(stripeSubIdToCancel);
      } else if (getStripeConfig().enabled) {
        try {
          await cancelStripeSubscription(stripeSubIdToCancel);
        } catch (error) {
          this.logger.error(
            `Failed to cancel replaced Stripe subscription ${stripeSubIdToCancel} after activation commit`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }
    }

    return outcome;
  }

  async syncStripeSubscription(
    input: StripeSubscriptionSyncInput,
    tx?: Prisma.TransactionClient,
  ): Promise<BillingSubscription> {
    let stripeSubIdToCancel: string | null = null;
    const subscription = await this.withTenantTx(
      input.tenantId,
      async (client, tenantId) => {
        await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${tenantId}))`;
        const existing = await client.billingSubscription.findUnique({
          where: { tenantId },
        });

        if (
          existing &&
          existing.provider !== 'STRIPE' &&
          !(existing.plan === 'FREE' || existing.status === 'CANCELED')
        ) {
          return existing;
        }
        if (
          existing &&
          existing.stripeSubscriptionId &&
          input.stripeSubscriptionId &&
          existing.stripeSubscriptionId !== input.stripeSubscriptionId
        ) {
          return existing;
        }
        if (
          existing &&
          input.downgrade &&
          existing.status === 'ACTIVE' &&
          (existing.provider !== 'STRIPE' ||
            (existing.stripeSubscriptionId &&
              input.stripeSubscriptionId &&
              existing.stripeSubscriptionId !== input.stripeSubscriptionId))
        ) {
          return existing;
        }

        const nextPlan: TenantPlan = input.downgrade ? 'FREE' : input.plan;
        const nextPeriodStart =
          input.currentPeriodStart ?? existing?.currentPeriodStart ?? null;
        const nextPeriodEnd =
          input.currentPeriodEnd ?? existing?.currentPeriodEnd ?? null;
        const nextStripeSubId = input.downgrade
          ? null
          : (input.stripeSubscriptionId ??
            existing?.stripeSubscriptionId ??
            null);

        if (
          input.downgrade &&
          input.shouldCancelInStripe &&
          input.stripeSubscriptionId
        ) {
          stripeSubIdToCancel = input.stripeSubscriptionId;
        }

        const subscription = await client.billingSubscription.upsert({
          where: { tenantId },
          create: {
            tenantId,
            plan: nextPlan,
            status: input.status,
            provider: 'STRIPE',
            interval: input.interval,
            currentPeriodStart: nextPeriodStart,
            currentPeriodEnd: nextPeriodEnd,
            cancelAtPeriodEnd: input.cancelAtPeriodEnd,
            stripeCustomerId: input.stripeCustomerId,
            stripeSubscriptionId: nextStripeSubId,
          },
          update: {
            plan: nextPlan,
            status: input.status,
            provider: 'STRIPE',
            interval: input.interval,
            currentPeriodStart: nextPeriodStart,
            currentPeriodEnd: nextPeriodEnd,
            cancelAtPeriodEnd: input.cancelAtPeriodEnd,
            stripeSubscriptionId: nextStripeSubId,
            ...(input.stripeCustomerId
              ? { stripeCustomerId: input.stripeCustomerId }
              : {}),
          },
        });

        const changedPlan = !existing || existing.plan !== nextPlan;
        if (changedPlan) {
          await client.tenant.update({
            where: { id: tenantId },
            data: { plan: nextPlan },
          });
          await client.organizationAuditLog.create({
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
      tx,
    );

    if (stripeSubIdToCancel) {
      if (input.onCancelStripeSubscription) {
        input.onCancelStripeSubscription(stripeSubIdToCancel);
      } else if (getStripeConfig().enabled) {
        try {
          await cancelStripeSubscription(stripeSubIdToCancel);
        } catch (error) {
          this.logger.warn(
            `Stripe subscription ${stripeSubIdToCancel} could not be canceled on downgrade: ${
              error instanceof Error ? error.message : 'unknown error'
            }`,
          );
        }
      }
    }

    return subscription;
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

    const now = new Date();
    const nowMs = now.getTime();
    const graceCutoff = new Date(nowMs - STRIPE_PAST_DUE_GRACE_MS);
    const end = subscription.currentPeriodEnd;
    const isCanceled = subscription.status === 'CANCELED';
    const isNonStripe =
      subscription.provider !== 'STRIPE' || !subscription.stripeSubscriptionId;
    const isNonStripeExpired =
      isNonStripe && Boolean(end && end.getTime() <= nowMs);
    const pastDueExpired = Boolean(
      subscription.provider === 'STRIPE' &&
        subscription.stripeSubscriptionId &&
        subscription.status === 'PAST_DUE' &&
        isStripePastDueExpired(subscription, now),
    );

    if (!isCanceled && !isNonStripeExpired && !pastDueExpired) {
      return subscription;
    }

    let stripeSubIdToCancel: string | null = null;
    const updated = await this.tenantDb.withExplicitTenant(
      tenantId,
      async (tx, activeId) => {
        if (typeof tx.$executeRaw === 'function') {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('billing_tenant:' || ${activeId}))`;
        }
        const before = await tx.billingSubscription.findUnique({
          where: { tenantId: activeId },
          select: { stripeSubscriptionId: true, status: true },
        });
        const claim = await tx.billingSubscription.updateMany({
          where: {
            tenantId: activeId,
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

        const current = await tx.billingSubscription.findUnique({
          where: { tenantId: activeId },
        });
        if (claim.count === 0) {
          return current;
        }
        if (before?.stripeSubscriptionId && before.status !== 'CANCELED') {
          stripeSubIdToCancel = before.stripeSubscriptionId;
        }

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
              reason: pastDueExpired
                ? 'stripe_past_due_expired'
                : isCanceled
                  ? 'subscription_canceled'
                  : 'period_ended',
            },
          },
        });
        return current;
      },
    );

    if (stripeSubIdToCancel && getStripeConfig().enabled) {
      try {
        await cancelStripeSubscription(stripeSubIdToCancel);
      } catch (error) {
        this.logger.error(
          `Failed to cancel Stripe subscription ${stripeSubIdToCancel} after expiring local access`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    return updated;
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

  async runWithEventLock<T>(
    provider: BillingProvider,
    lockScopeId: string,
    op: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const lockKey = `billing_scope:${provider}:${lockScopeId}`;
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      return op(tx);
    });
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

  findEventById(id: string, tx?: Prisma.TransactionClient) {
    return (tx ?? this.prisma).billingEvent.findUnique({ where: { id } });
  }

  async markEventProcessed(
    eventId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    await (tx ?? this.prisma).billingEvent.update({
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

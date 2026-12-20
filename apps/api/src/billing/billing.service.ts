import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  BillingInterval,
  BillingProvider,
  BillingSubscriptionStatus,
  Prisma,
} from '../generated/prisma/client.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import {
  BILLING_PLANS,
  PLAN_CATALOG,
  PLAN_ORDER,
  getPlanLabel,
  getPlanPrice,
  isBillingInterval,
  isBillingProvider,
  isPaidPlan,
  makePaymentReference,
  type PaidPlan,
} from './billing.constants.js';
import { PlanEntitlementsService } from './plan-entitlements.service.js';
import {
  MAX_OPEN_BANK_PAYMENTS,
  describeProviders,
  getBankConfig,
  getStripeConfig,
  isBillingReviewer,
} from './billing.config.js';
import { BillingRepository } from './billing.repository.js';
import { BillingReceiptService } from './billing-receipt.service.js';
import {
  asBoolean,
  asNumber,
  asObject,
  asString,
  parseStripeEvent,
  readStripePeriod,
} from './billing.webhook.util.js';
import {
  toBillingPaymentDto,
  toBillingSubscriptionDto,
  type BillingCheckoutDto,
  type BillingCheckoutResponseDto,
  type BillingOverviewDto,
  type BillingPlanDto,
  type BillingPaymentDto,
  type WorkspaceEntitlementsDto,
} from './dto/billing.dto.js';
import { buildBankTransferInfo } from './providers/bank.provider.js';
import {
  cancelStripeSubscription,
  createStripeCheckoutSession,
  createStripePortalSession,
  setStripeSubscriptionCancellation,
} from './providers/stripe.provider.js';
import { verifyStripeSignature } from './providers/signature.util.js';
import { resolveStripePlan } from './billing.stripe-plan.js';
type JsonObject = Record<string, unknown>;
@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  constructor(
    private readonly repository: BillingRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
    @Optional() private readonly receipts?: BillingReceiptService,
  ) {}
  async getEntitlements(tenantId: string): Promise<WorkspaceEntitlementsDto> {
    const [tenant, subscriptionRow] = await Promise.all([
      this.repository.getTenant(tenantId),
      this.repository.findSubscription(tenantId),
    ]);
    const subscription = await this.repository.expireIfNeeded(
      tenantId,
      subscriptionRow,
    );
    const activePlan = subscription?.plan ?? tenant?.plan ?? 'FREE';
    if (this.entitlements) {
      return this.entitlements.getEntitlements(tenantId, activePlan);
    }
    const definition = PLAN_CATALOG[activePlan];
    return {
      plan: definition.id,
      planName: definition.name,
      limits: definition.limits,
      entitlements: definition.entitlements,
      usage: {
        members: 0,
        activeMembers: 0,
        pendingInvitations: 0,
        records: 0,
        storageBytes: 0,
        customDashboards: 0,
      },
    };
  }
  async getOverview(
    tenantId: string,
    actor?: ActiveActor,
  ): Promise<BillingOverviewDto> {
    const [tenant, subscriptionRow, payments, usage] = await Promise.all([
      this.repository.getTenant(tenantId),
      this.repository.findSubscription(tenantId),
      this.repository.listPayments(tenantId),
      this.entitlements
        ? this.entitlements.getUsage(tenantId)
        : Promise.resolve({
            members: 0,
            activeMembers: 0,
            pendingInvitations: 0,
            records: 0,
            storageBytes: 0,
            customDashboards: 0,
          }),
    ]);
    const subscription = await this.repository.expireIfNeeded(
      tenantId,
      subscriptionRow,
    );
    const activePlan = subscription?.plan ?? tenant?.plan ?? 'FREE';
    const plans: BillingPlanDto[] = PLAN_ORDER.map((id) => {
      const plan = PLAN_CATALOG[id];
      return {
        id: plan.id,
        name: plan.name,
        summary: plan.summary,
        recommended: plan.recommended,
        features: plan.features,
        limits: plan.limits,
        entitlements: plan.entitlements,
        prices: plan.prices,
      };
    });
    return {
      plan: activePlan,
      planName: getPlanLabel(activePlan),
      subscription: subscription
        ? toBillingSubscriptionDto(subscription)
        : null,
      usage,
      plans,
      providers: describeProviders(),
      payments: payments.map(toBillingPaymentDto),
      canReviewBankTransfers: isBillingReviewer(actor?.email),
    };
  }
  async createCheckout(input: {
    tenantId: string;
    actor: ActiveActor;
    dto: BillingCheckoutDto;
  }): Promise<BillingCheckoutResponseDto> {
    const { tenantId, actor } = input;
    const dto =
      input.dto && typeof input.dto === 'object' && !Array.isArray(input.dto)
        ? input.dto
        : ({} as BillingCheckoutDto);
    if (!isPaidPlan(dto.plan)) {
      throw new BadRequestException('Choose the Growth or Scale plan.');
    }
    if (!isBillingInterval(dto.interval)) {
      throw new BadRequestException('Choose a monthly or yearly plan.');
    }
    if (!isBillingProvider(dto.provider)) {
      throw new BadRequestException('Choose a payment method.');
    }
    const plan: PaidPlan = dto.plan;
    const interval: BillingInterval = dto.interval;
    const provider: BillingProvider = dto.provider;
    this.assertProviderAvailable(provider);
    const subscriptionRow = await this.repository.findSubscription(tenantId);
    const subscription = await this.repository.expireIfNeeded(
      tenantId,
      subscriptionRow,
    );
    if (
      subscription?.provider === 'STRIPE' &&
      subscription.stripeSubscriptionId &&
      subscription.status !== 'CANCELED' &&
      (provider === 'STRIPE' || !subscription.cancelAtPeriodEnd)
    ) {
      throw new ConflictException(
        provider === 'STRIPE'
          ? 'This workspace already has a card subscription. Use Manage billing to change or cancel it.'
          : 'This workspace has an active card subscription. Cancel card auto-renewal before switching payment methods.',
      );
    }
    if (
      subscription &&
      subscription.plan !== 'FREE' &&
      subscription.status !== 'CANCELED' &&
      subscription.currentPeriodEnd &&
      subscription.currentPeriodEnd.getTime() > Date.now() &&
      PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(subscription.plan)
    ) {
      throw new ConflictException(
        'This workspace is already on a higher active plan. Wait until the current billing period ends before switching to a lower tier.',
      );
    }
    if (provider === 'BANK') {
      const openBankPayments =
        await this.repository.countOpenBankPayments(tenantId);
      if (openBankPayments >= MAX_OPEN_BANK_PAYMENTS) {
        throw new ConflictException(
          'You already have pending bank transfers awaiting review. Wait for review or complete an existing request first.',
        );
      }
    }
    const currency =
      provider === 'STRIPE' ? getStripeConfig().currency : 'VND';
    const amount = getPlanPrice(plan, interval, currency);
    const planName = BILLING_PLANS[plan].name;
    const payment = await this.createPaymentRow(tenantId, actor, {
      plan,
      interval,
      provider,
      amount,
      currency,
      description: `${planName} plan, ${interval === 'YEARLY' ? 'yearly' : 'monthly'}`,
    });
    let result: BillingCheckoutResponseDto;
    try {
      result = await this.startProviderPayment({
        tenantId,
        actor,
        paymentId: payment.id,
        reference: payment.reference,
        plan,
        interval,
        provider,
        amount,
        currency,
        customerId: subscription?.stripeCustomerId ?? null,
      });
    } catch (error) {
      await this.repository
        .setPaymentStatus(tenantId, payment.id, 'FAILED', undefined, [
          'PENDING',
        ])
        .catch(() => undefined);
      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException(
        'The payment could not be started. Please try again.',
      );
    }
    try {
      await this.repository.recordAudit({
        tenantId,
        actorId: actor.userId,
        action: 'BILLING_PAYMENT_CREATED',
        targetLabel: `${planName} plan`,
        metadata: {
          provider,
          interval,
          paymentId: payment.id,
          reference: payment.reference,
          amount,
          currency,
        },
      });
    } catch (auditError) {
      this.logger.warn(
        `Billing payment ${payment.id} created, but audit logging failed: ${
          auditError instanceof Error ? auditError.message : 'unknown'
        }`,
      );
    }
    return result;
  }
  async createPortal(tenantId: string): Promise<{ url: string | null }> {
    const config = getStripeConfig();
    if (!config.enabled) {
      throw new BadRequestException('Card billing is not available yet.');
    }
    const subscription = await this.repository.findSubscription(tenantId);
    if (!subscription?.stripeCustomerId) {
      throw new BadRequestException('This workspace has no card subscription.');
    }
    return createStripePortalSession(subscription.stripeCustomerId);
  }
  async markTransferred(
    tenantId: string,
    actor: ActiveActor,
    paymentId: string,
  ): Promise<BillingPaymentDto> {
    const payment = await this.repository.findPayment(tenantId, paymentId);
    if (!payment || payment.provider !== 'BANK') {
      throw new BadRequestException('Bank transfer payment not found.');
    }
    if (payment.status === 'PAID' || payment.status === 'AWAITING_REVIEW') {
      return toBillingPaymentDto(payment);
    }
    if (payment.status !== 'PENDING') {
      throw new BadRequestException(
        'This bank transfer request is closed. Start a new payment to try again.',
      );
    }
    const updated = await this.repository.setPaymentStatus(
      tenantId,
      payment.id,
      'AWAITING_REVIEW',
      undefined,
      ['PENDING'],
    );
    await this.repository.recordAudit({
      tenantId,
      actorId: actor.userId,
      action: 'BILLING_PAYMENT_TRANSFERRED',
      targetLabel: `${payment.plan} plan`,
      metadata: { paymentId: payment.id, reference: payment.reference },
    });
    return toBillingPaymentDto(updated);
  }
  async confirmPayment(
    tenantId: string,
    actor: ActiveActor,
    paymentId: string,
  ): Promise<BillingPaymentDto> {
    this.assertBillingReviewer(actor);
    const payment = await this.repository.findPayment(tenantId, paymentId);
    if (!payment) {
      throw new BadRequestException('Payment not found.');
    }
    if (payment.provider !== 'BANK') {
      throw new BadRequestException(
        'Only bank transfers are confirmed manually. Card payments confirm automatically.',
      );
    }
    if (payment.status !== 'PENDING' && payment.status !== 'AWAITING_REVIEW') {
      throw new BadRequestException('This payment is not waiting for review.');
    }
    if (!isPaidPlan(payment.plan)) {
      throw new BadRequestException('Payment is not linked to a paid plan.');
    }
    const result = await this.repository.activatePayment({
      tenantId,
      paymentId: payment.id,
      plan: payment.plan,
      interval: payment.interval,
      provider: 'BANK',
      actorId: actor.userId,
      startAtExistingEnd: true,
      auditAction: 'BILLING_PAYMENT_CONFIRMED',
    });
    void this.receipts?.sendReceiptForPayment(tenantId, result.payment.id);
    return toBillingPaymentDto(result.payment);
  }
  async rejectPayment(
    tenantId: string,
    actor: ActiveActor,
    paymentId: string,
  ): Promise<BillingPaymentDto> {
    this.assertBillingReviewer(actor);
    const payment = await this.repository.findPayment(tenantId, paymentId);
    if (!payment) {
      throw new BadRequestException('Payment not found.');
    }
    if (payment.provider !== 'BANK') {
      throw new BadRequestException(
        'Only bank transfers can be rejected manually.',
      );
    }
    if (payment.status !== 'PENDING' && payment.status !== 'AWAITING_REVIEW') {
      throw new BadRequestException('This payment is not waiting for review.');
    }
    const updated = await this.repository.setPaymentStatus(
      tenantId,
      payment.id,
      'CANCELLED',
      undefined,
      ['PENDING', 'AWAITING_REVIEW'],
    );
    await this.repository.recordAudit({
      tenantId,
      actorId: actor.userId,
      action: 'BILLING_PAYMENT_REJECTED',
      targetLabel: `${payment.plan} plan`,
      metadata: { paymentId: payment.id, reference: payment.reference },
    });
    return toBillingPaymentDto(updated);
  }
  async cancelSubscription(
    tenantId: string,
    actor: ActiveActor,
  ): Promise<BillingOverviewDto> {
    const existing = await this.repository.findSubscription(tenantId);
    const subscription = await this.repository.expireIfNeeded(
      tenantId,
      existing,
    );
    if (!subscription || subscription.plan === 'FREE') {
      throw new BadRequestException('This workspace is on the Starter plan.');
    }
    if (
      subscription.provider !== 'STRIPE' ||
      !subscription.stripeSubscriptionId ||
      subscription.status === 'CANCELED'
    ) {
      throw new BadRequestException(
        'Only an active recurring card subscription can be canceled.',
      );
    }
    if (!subscription.cancelAtPeriodEnd) {
      await setStripeSubscriptionCancellation(
        subscription.stripeSubscriptionId,
        true,
      );
    }
    await this.repository.setCancelAtPeriodEnd(
      tenantId,
      true,
      actor.userId,
      'BILLING_SUBSCRIPTION_CANCELED',
    );
    return this.getOverview(tenantId, actor);
  }
  async resumeSubscription(
    tenantId: string,
    actor: ActiveActor,
  ): Promise<BillingOverviewDto> {
    const existing = await this.repository.findSubscription(tenantId);
    const subscription = await this.repository.expireIfNeeded(
      tenantId,
      existing,
    );
    if (!subscription || subscription.plan === 'FREE') {
      throw new BadRequestException('This workspace is on the Starter plan.');
    }
    if (
      subscription.provider !== 'STRIPE' ||
      !subscription.stripeSubscriptionId ||
      subscription.status === 'CANCELED'
    ) {
      throw new BadRequestException(
        'Only an active recurring card subscription can be resumed.',
      );
    }
    await setStripeSubscriptionCancellation(
      subscription.stripeSubscriptionId,
      false,
    );
    await this.repository.setCancelAtPeriodEnd(
      tenantId,
      false,
      actor.userId,
      'BILLING_SUBSCRIPTION_RESUMED',
    );
    return this.getOverview(tenantId, actor);
  }
  async handleStripeWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ): Promise<{ received: boolean; duplicate?: boolean; rejected?: boolean }> {
    const config = getStripeConfig();
    if (!config.enabled || !config.webhookSecret) {
      throw new ServiceUnavailableException(
        'Card billing is not available yet.',
      );
    }
    if (!rawBody) {
      throw new BadRequestException('Missing request body.');
    }
    const raw = rawBody.toString('utf8');
    if (
      !verifyStripeSignature({
        rawBody: raw,
        header: signature,
        secret: config.webhookSecret,
      })
    ) {
      throw new BadRequestException('Invalid webhook signature.');
    }
    const event = parseStripeEvent(raw);
    if (!event) {
      throw new BadRequestException('Invalid webhook payload.');
    }
    const metadata = asObject(event.object.metadata);
    const tenantId = asString(metadata.tenantId);
    const { event: record, isNew } = await this.repository.beginEvent({
      provider: 'STRIPE',
      eventId: event.id,
      type: event.type,
      tenantId,
      payload: event as unknown as Prisma.InputJsonValue,
    });
    if (!isNew && record.processedAt) {
      return { received: true, duplicate: true };
    }
    const receipts: Array<{ tenantId: string; paymentId: string }> = [];
    const recordReceipt = (receipt: { tenantId: string; paymentId: string }) => {
      receipts.push(receipt);
    };
    const stripeCancels: string[] = [];
    const recordStripeCancel = (subscriptionId: string) => {
      stripeCancels.push(subscriptionId);
    };
    const execute = async (
      tx?: Prisma.TransactionClient,
    ): Promise<{ received: boolean; duplicate?: boolean }> => {
      if (tx && typeof this.repository.findEventById === 'function') {
        const current = await this.repository.findEventById(record.id, tx);
        if (current?.processedAt) return { received: true, duplicate: true };
      }
      if (tx) {
        await this.processStripeEvent(
          event.type,
          event.object,
          tx,
          recordReceipt,
          recordStripeCancel,
        );
      } else {
        await this.processStripeEvent(
          event.type,
          event.object,
          undefined,
          recordReceipt,
          recordStripeCancel,
        );
      }
      await (tx
        ? this.repository.markEventProcessed(record.id, tx)
        : this.repository.markEventProcessed(record.id));
      return { received: true };
    };
    let result: { received: boolean; duplicate?: boolean; rejected?: boolean };
    try {
      result =
        typeof this.repository.runWithEventLock === 'function'
          ? await this.repository.runWithEventLock(
              'STRIPE',
              tenantId ?? event.id,
              execute,
            )
          : await execute();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown webhook error';
      await this.repository.markEventFailed(record.id, message);
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        this.logger.error(
          `Stripe webhook event ${event.id} (${event.type}) permanently rejected: ${message}`,
        );
        return { received: true, rejected: true };
      }
      throw error;
    }
    if (stripeCancels.length > 0 && getStripeConfig().enabled) {
      for (const subscriptionId of stripeCancels) {
        try {
          await cancelStripeSubscription(subscriptionId);
        } catch (error) {
          this.logger.error(
            `Failed to cancel Stripe subscription ${subscriptionId} after webhook commit`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }
    }
    for (const receipt of receipts) {
      void this.receipts?.sendReceiptForPayment(
        receipt.tenantId,
        receipt.paymentId,
      );
    }
    return result;
  }
  private async processStripeEvent(
    type: string,
    object: JsonObject,
    tx?: Prisma.TransactionClient,
    onActivated?: (receipt: { tenantId: string; paymentId: string }) => void,
    onCancelStripeSubscription?: (subscriptionId: string) => void,
  ): Promise<void> {
    if (type === 'checkout.session.completed') {
      if (tx) {
        await this.handleStripeCheckoutCompleted(
          object,
          tx,
          onActivated,
          onCancelStripeSubscription,
        );
      } else {
        await this.handleStripeCheckoutCompleted(
          object,
          undefined,
          onActivated,
          onCancelStripeSubscription,
        );
      }
      return;
    }
    if (type === 'checkout.session.expired') {
      if (tx) await this.handleStripeCheckoutExpired(object, tx);
      else await this.handleStripeCheckoutExpired(object);
      return;
    }
    if (
      type === 'customer.subscription.created' ||
      type === 'customer.subscription.updated' ||
      type === 'customer.subscription.deleted'
    ) {
      if (tx) {
        await this.handleStripeSubscriptionChanged(
          type,
          object,
          tx,
          onCancelStripeSubscription,
        );
      } else {
        await this.handleStripeSubscriptionChanged(
          type,
          object,
          undefined,
          onCancelStripeSubscription,
        );
      }
    }
  }
  private async handleStripeCheckoutCompleted(
    session: JsonObject,
    tx?: Prisma.TransactionClient,
    onActivated?: (receipt: { tenantId: string; paymentId: string }) => void,
    onCancelStripeSubscription?: (subscriptionId: string) => void,
  ): Promise<void> {
    if (asString(session.mode) !== 'subscription') return;
    const paymentStatus = asString(session.payment_status);
    if (paymentStatus !== 'paid') {
      return;
    }
    const metadata = asObject(session.metadata);
    const tenantId = asString(metadata.tenantId);
    const paymentId = asString(metadata.paymentId);
    const plan = metadata.plan;
    const interval = metadata.interval;
    if (
      !tenantId ||
      !paymentId ||
      !isPaidPlan(plan) ||
      !isBillingInterval(interval)
    ) {
      this.logger.warn(
        `Ignoring Stripe checkout.session.completed ${asString(session.id) ?? 'unknown'} due to missing/invalid metadata`,
      );
      return;
    }
    const payment = tx
      ? await this.repository.findPayment(tenantId, paymentId, tx)
      : await this.repository.findPayment(tenantId, paymentId);
    if (
      !payment ||
      payment.provider !== 'STRIPE' ||
      payment.plan !== plan ||
      payment.interval !== interval
    ) {
      throw new BadRequestException(
        'Stripe checkout session does not match an existing payment record.',
      );
    }
    const sessionId = asString(session.id);
    if (payment.providerRef && sessionId && payment.providerRef !== sessionId) {
      throw new BadRequestException(
        'Stripe checkout session reference does not match.',
      );
    }
    const amountTotal = asNumber(session.amount_total);
    if (amountTotal === null || amountTotal !== payment.amount) {
      throw new BadRequestException('Stripe checkout amount does not match.');
    }
    const sessionCurrency = asString(session.currency)?.toUpperCase();
    if (
      sessionCurrency &&
      payment.currency &&
      sessionCurrency !== payment.currency.toUpperCase()
    ) {
      throw new BadRequestException(
        'Stripe checkout currency does not match.',
      );
    }
    if (payment.status === 'PAID') return;
    const activation = {
      tenantId,
      paymentId,
      plan,
      interval,
      provider: 'STRIPE' as const,
      providerRef: sessionId,
      ...(tx && onCancelStripeSubscription
        ? { onCancelStripeSubscription }
        : {}),
      stripe: {
        status: 'ACTIVE' as const,
        customerId: asString(session.customer),
        subscriptionId: asString(session.subscription),
      },
      auditAction: 'BILLING_PAYMENT_CONFIRMED',
    };
    if (tx) await this.repository.activatePayment(activation, tx);
    else await this.repository.activatePayment(activation);
    onActivated?.({ tenantId, paymentId });
  }
  private async handleStripeCheckoutExpired(
    session: JsonObject,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const metadata = asObject(session.metadata);
    const tenantId = asString(metadata.tenantId);
    const paymentId = asString(metadata.paymentId);
    if (!tenantId || !paymentId) return;
    const payment = tx
      ? await this.repository.findPayment(tenantId, paymentId, tx)
      : await this.repository.findPayment(tenantId, paymentId);
    if (!payment || payment.status !== 'PENDING') return;
    const statusArgs: [
      string,
      string,
      'EXPIRED',
      undefined,
      ['PENDING'],
    ] = [tenantId, paymentId, 'EXPIRED', undefined, ['PENDING']];
    if (tx) await this.repository.setPaymentStatus(...statusArgs, tx);
    else await this.repository.setPaymentStatus(...statusArgs);
  }
  private async handleStripeSubscriptionChanged(
    type: string,
    subscription: JsonObject,
    tx?: Prisma.TransactionClient,
    onCancelStripeSubscription?: (subscriptionId: string) => void,
  ): Promise<void> {
    const metadata = asObject(subscription.metadata);
    const tenantId = asString(metadata.tenantId);
    const items = asObject(subscription.items);
    const firstItem = Array.isArray(items.data)
      ? asObject(items.data[0])
      : {};
    const price = asObject(firstItem.price);
    const recurring = asObject(price.recurring);
    const stripeRecurringInterval = asString(recurring.interval);
    const interval =
      stripeRecurringInterval === 'year'
        ? 'YEARLY'
        : stripeRecurringInterval === 'month'
          ? 'MONTHLY'
          : metadata.interval;
    const plan = resolveStripePlan(price, interval, metadata.plan);
    if (!tenantId || !isPaidPlan(plan) || !isBillingInterval(interval)) {
      return;
    }
    const stripeStatus = asString(subscription.status) ?? '';
    if (
      (type === 'customer.subscription.created' ||
        type === 'customer.subscription.updated') &&
      stripeStatus === 'incomplete'
    ) {
      return;
    }
    const active = stripeStatus === 'active' || stripeStatus === 'trialing';
    const pastDue = stripeStatus === 'past_due';
    const ended = type === 'customer.subscription.deleted' || (!active && !pastDue);
    const status: BillingSubscriptionStatus = active
      ? 'ACTIVE'
      : pastDue
        ? 'PAST_DUE'
        : 'CANCELED';
    const period = readStripePeriod(subscription);
    const sync = {
      tenantId,
      plan,
      interval,
      status,
      currentPeriodStart: period.start,
      currentPeriodEnd: period.end,
      cancelAtPeriodEnd:
        asBoolean(subscription.cancel_at_period_end) ||
        asNumber(subscription.cancel_at) !== null,
      stripeCustomerId: asString(subscription.customer),
      stripeSubscriptionId: asString(subscription.id),
      downgrade: ended,
      isCreated: type === 'customer.subscription.created',
      shouldCancelInStripe:
        ended &&
        type !== 'customer.subscription.deleted' &&
        stripeStatus !== 'canceled' &&
        stripeStatus !== 'incomplete_expired',
      ...(tx && onCancelStripeSubscription
        ? { onCancelStripeSubscription }
        : {}),
    };
    if (tx) await this.repository.syncStripeSubscription(sync, tx);
    else await this.repository.syncStripeSubscription(sync);
  }
  private assertBillingReviewer(actor: ActiveActor): void {
    if (!isBillingReviewer(actor?.email)) {
      throw new ForbiddenException(
        'Only platform billing reviewers can confirm or reject bank transfers.',
      );
    }
  }
  private assertProviderAvailable(provider: BillingProvider): void {
    if (provider === 'STRIPE' && !getStripeConfig().enabled) {
      throw new BadRequestException('Card payments are not available yet.');
    }
    if (provider === 'BANK' && !getBankConfig().enabled) {
      throw new BadRequestException('Bank transfer is not available yet.');
    }
  }
  private async createPaymentRow(
    tenantId: string,
    actor: ActiveActor,
    input: {
      plan: PaidPlan;
      interval: BillingInterval;
      provider: BillingProvider;
      amount: number;
      currency: string;
      description: string;
    },
  ) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.repository.createPayment(tenantId, {
          ...input,
          reference: makePaymentReference(),
          createdById: actor.userId,
        });
      } catch (error) {
        if ((error as { code?: string }).code !== 'P2002') throw error;
      }
    }
    throw new ConflictException(
      'Could not reserve a payment reference. Please try again.',
    );
  }
  private async startProviderPayment(input: {
    tenantId: string;
    actor: ActiveActor;
    paymentId: string;
    reference: string;
    plan: PaidPlan;
    interval: BillingInterval;
    provider: BillingProvider;
    amount: number;
    currency: string;
    customerId: string | null;
  }): Promise<BillingCheckoutResponseDto> {
    const planName = BILLING_PLANS[input.plan].name;
    if (input.provider === 'STRIPE') {
      const session = await createStripeCheckoutSession({
        paymentId: input.paymentId,
        tenantId: input.tenantId,
        plan: input.plan,
        interval: input.interval,
        amount: input.amount,
        currency: input.currency,
        productName: `Velora CRM ${planName}`,
        customerEmail: input.actor.email,
        customerId: input.customerId,
      });
      const payment = await this.repository.updatePaymentDetails(
        input.tenantId,
        input.paymentId,
        {
          providerRef: session.id,
          checkoutUrl: session.url,
          metadata: { stripeSessionId: session.id },
        },
      );
      return {
        payment: toBillingPaymentDto(payment),
        checkoutUrl: session.url,
        bank: null,
      };
    }
    const bank = buildBankTransferInfo({
      reference: input.reference,
      amount: input.amount,
      currency: input.currency,
    });
    const payment = await this.repository.findPayment(
      input.tenantId,
      input.paymentId,
    );
    if (!payment || !bank) {
      throw new BadGatewayException(
        'Bank transfer details are not available yet.',
      );
    }
    return {
      payment: toBillingPaymentDto(payment),
      checkoutUrl: null,
      bank,
    };
  }
}
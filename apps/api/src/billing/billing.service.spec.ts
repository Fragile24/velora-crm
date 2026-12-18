import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../generated/prisma/client.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { BillingRepository } from './billing.repository.js';
import { BillingService } from './billing.service.js';
import { hmacSha256Hex } from './providers/signature.util.js';

const ACTOR: ActiveActor = {
  userId: 'user_1',
  memberId: 'member_1',
  email: 'owner@example.com',
  name: 'Owner',
  avatarUrl: null,
  preferredLocale: null,
  baseRole: 'OWNER',
  status: 'ACTIVE',
  organizationRoleId: null,
  roleName: 'Owner',
  roleSlug: 'owner',
  isSystemRole: true,
  permissions: [],
};

function makeService() {
  const repository = {
    getTenant: vi.fn(),
    findSubscription: vi.fn(),
    listPayments: vi.fn(),
    countOpenBankPayments: vi.fn().mockResolvedValue(0),
    createPayment: vi.fn(),
    findPayment: vi.fn(),
    findPaymentByProviderRef: vi.fn(),
    updatePaymentDetails: vi.fn(),
    setPaymentStatus: vi.fn(),
    activatePayment: vi.fn(),
    syncStripeSubscription: vi.fn(),
    setCancelAtPeriodEnd: vi.fn(),
    expireIfNeeded: vi.fn(async (_tenantId, subscription) => subscription),
    recordAudit: vi.fn(),
    beginEvent: vi.fn(),
    markEventProcessed: vi.fn(),
    markEventFailed: vi.fn(),
  };
  const service = new BillingService(
    repository as unknown as BillingRepository,
  );
  return { service, repository };
}

const ENV_KEYS = [
  'BILLING_STRIPE_SECRET_KEY',
  'BILLING_STRIPE_WEBHOOK_SECRET',
  'BILLING_MOMO_PARTNER_CODE',
  'BILLING_MOMO_ACCESS_KEY',
  'BILLING_MOMO_SECRET_KEY',
  'BILLING_BANK_BIN',
  'BILLING_BANK_ACCOUNT_NUMBER',
  'BILLING_ADMIN_EMAILS',
] as const;

describe('BillingService', () => {
  const saved = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = saved.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('rejects checkout when the provider is not configured', async () => {
    const { service } = makeService();
    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: { plan: 'PRO', interval: 'MONTHLY', provider: 'STRIPE' },
      }),
    ).rejects.toThrow('Card payments are not available yet.');
  });

  it('rejects an unsupported plan before touching the repository', async () => {
    const { service, repository } = makeService();
    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: {
          plan: 'FREE' as never,
          interval: 'MONTHLY',
          provider: 'BANK',
        },
      }),
    ).rejects.toThrow('Choose the Growth or Scale plan.');
    expect(repository.createPayment).not.toHaveBeenCalled();
  });

  it('rejects a Stripe webhook with a bad signature', async () => {
    process.env.BILLING_STRIPE_SECRET_KEY = 'sk_test';
    process.env.BILLING_STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const { service } = makeService();
    await expect(
      service.handleStripeWebhook(
        Buffer.from('{"id":"evt_1","type":"checkout.session.completed"}'),
        't=1,v1=deadbeef',
      ),
    ).rejects.toThrow('Invalid webhook signature.');
  });

  it('rejects a MoMo IPN with a bad signature', async () => {
    process.env.BILLING_MOMO_PARTNER_CODE = 'MOMO_TEST';
    process.env.BILLING_MOMO_ACCESS_KEY = 'access';
    process.env.BILLING_MOMO_SECRET_KEY = 'secret';
    const { service } = makeService();
    await expect(
      service.handleMomoWebhook({
        orderId: 'pay_1',
        amount: 299_000,
        resultCode: 0,
        extraData: Buffer.from(
          JSON.stringify({ tenantId: 'tenant_1' }),
        ).toString('base64'),
        signature: 'not-a-signature',
      }),
    ).rejects.toThrow('Invalid webhook signature.');
  });

  it('blocks workspace owners from self-confirming or rejecting bank transfers', async () => {
    const { service, repository } = makeService();

    await expect(
      service.confirmPayment('tenant_1', ACTOR, 'pay_1'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.rejectPayment('tenant_1', ACTOR, 'pay_1'),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.findPayment).not.toHaveBeenCalled();
    expect(repository.activatePayment).not.toHaveBeenCalled();
  });

  it('allows configured platform billing reviewers to confirm pending bank transfers', async () => {
    process.env.BILLING_ADMIN_EMAILS = 'ops@velora.test, owner@example.com';
    const { service, repository } = makeService();
    const pendingBank = {
      id: 'pay_1',
      reference: 'VL12345',
      provider: 'BANK',
      status: 'AWAITING_REVIEW',
      plan: 'PRO',
      interval: 'MONTHLY',
      amount: 690_000,
      currency: 'VND',
      description: 'Growth plan, monthly',
      checkoutUrl: null,
      paidAt: null,
      periodEnd: null,
      createdAt: new Date(),
    };
    repository.findPayment.mockResolvedValue(pendingBank);
    repository.activatePayment.mockResolvedValue({
      payment: { ...pendingBank, status: 'PAID' },
    });

    const result = await service.confirmPayment('tenant_1', ACTOR, 'pay_1');
    expect(result.status).toBe('PAID');
    expect(repository.activatePayment).toHaveBeenCalledTimes(1);
  });

  it('prevents resurrecting a cancelled or failed bank transfer via markTransferred', async () => {
    const { service, repository } = makeService();
    repository.findPayment.mockResolvedValue({
      id: 'pay_closed',
      provider: 'BANK',
      status: 'CANCELLED',
      plan: 'ENTERPRISE',
    });

    await expect(
      service.markTransferred('tenant_1', ACTOR, 'pay_closed'),
    ).rejects.toThrow(BadRequestException);
    expect(repository.setPaymentStatus).not.toHaveBeenCalled();
  });

  it('caps open pending bank transfer requests per workspace', async () => {
    process.env.BILLING_BANK_BIN = '970415';
    process.env.BILLING_BANK_ACCOUNT_NUMBER = '1234567890';
    const { service, repository } = makeService();
    repository.findSubscription.mockResolvedValue(null);
    repository.countOpenBankPayments.mockResolvedValue(3);

    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: { plan: 'PRO', interval: 'MONTHLY', provider: 'BANK' },
      }),
    ).rejects.toThrow(ConflictException);
    expect(repository.createPayment).not.toHaveBeenCalled();
  });

  it('blocks buying a lower paid tier while a higher paid tier is still active', async () => {
    process.env.BILLING_BANK_BIN = '970415';
    process.env.BILLING_BANK_ACCOUNT_NUMBER = '1234567890';
    const { service, repository } = makeService();
    repository.findSubscription.mockResolvedValue({
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      stripeSubscriptionId: null,
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: { plan: 'PRO', interval: 'MONTHLY', provider: 'BANK' },
      }),
    ).rejects.toThrow(ConflictException);
    expect(repository.createPayment).not.toHaveBeenCalled();
  });

  it('ignores unpaid Stripe checkout sessions and rejects amount mismatches', async () => {
    process.env.BILLING_STRIPE_SECRET_KEY = 'sk_test';
    process.env.BILLING_STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const { service, repository } = makeService();
    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_1', processedAt: null },
      isNew: true,
    });

    const sign = (body: string) => {
      const ts = Math.floor(Date.now() / 1000);
      const sig = hmacSha256Hex('whsec_test', `${ts}.${body}`);
      return `t=${ts},v1=${sig}`;
    };

    const unpaidBody = JSON.stringify({
      id: 'evt_unpaid',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_1',
          mode: 'subscription',
          payment_status: 'unpaid',
          amount_total: 2900,
          metadata: {
            tenantId: 'tenant_1',
            paymentId: 'pay_1',
            plan: 'PRO',
            interval: 'MONTHLY',
          },
        },
      },
    });

    await service.handleStripeWebhook(
      Buffer.from(unpaidBody),
      sign(unpaidBody),
    );
    expect(repository.activatePayment).not.toHaveBeenCalled();

    repository.findPayment.mockResolvedValue({
      id: 'pay_1',
      provider: 'STRIPE',
      plan: 'ENTERPRISE',
      interval: 'MONTHLY',
      amount: 9900,
      status: 'PENDING',
    });

    const tamperedBody = JSON.stringify({
      id: 'evt_tampered',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_2',
          mode: 'subscription',
          payment_status: 'paid',
          amount_total: 100,
          metadata: {
            tenantId: 'tenant_1',
            paymentId: 'pay_1',
            plan: 'ENTERPRISE',
            interval: 'MONTHLY',
          },
        },
      },
    });

    await expect(
      service.handleStripeWebhook(
        Buffer.from(tamperedBody),
        sign(tamperedBody),
      ),
    ).rejects.toThrow('Stripe checkout amount does not match.');
    expect(repository.activatePayment).not.toHaveBeenCalled();
  });

  it('downgrades incomplete or paused Stripe subscriptions to Starter', async () => {
    process.env.BILLING_STRIPE_SECRET_KEY = 'sk_test';
    process.env.BILLING_STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const { service, repository } = makeService();
    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_2', processedAt: null },
      isNew: true,
    });

    const body = JSON.stringify({
      id: 'evt_incomplete',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_1',
          customer: 'cus_1',
          status: 'incomplete',
          cancel_at_period_end: false,
          metadata: {
            tenantId: 'tenant_1',
            plan: 'ENTERPRISE',
            interval: 'MONTHLY',
          },
        },
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = hmacSha256Hex('whsec_test', `${ts}.${body}`);

    await service.handleStripeWebhook(Buffer.from(body), `t=${ts},v1=${sig}`);
    expect(repository.syncStripeSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ downgrade: true, status: 'CANCELED' }),
    );
  });

  it('blocks switching payment methods while Stripe subscription is active and blocks lower-tier checkout mid-period', async () => {
    process.env.BILLING_BANK_BIN = '970436';
    process.env.BILLING_BANK_ACCOUNT_NUMBER = '123456789';
    const { service, repository } = makeService();

    repository.findSubscription.mockResolvedValue({
      id: 'sub_1',
      plan: 'PRO',
      status: 'ACTIVE',
      provider: 'STRIPE',
      stripeSubscriptionId: 'sub_stripe_1',
      currentPeriodEnd: new Date(Date.now() + 86_400_000),
    });

    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: { plan: 'ENTERPRISE', interval: 'MONTHLY', provider: 'BANK' },
      }),
    ).rejects.toThrow(ConflictException);

    repository.findSubscription.mockResolvedValue({
      id: 'sub_2',
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      provider: 'BANK',
      stripeSubscriptionId: null,
      currentPeriodEnd: new Date(Date.now() + 86_400_000),
    });

    await expect(
      service.createCheckout({
        tenantId: 'tenant_1',
        actor: ACTOR,
        dto: { plan: 'PRO', interval: 'MONTHLY', provider: 'BANK' },
      }),
    ).rejects.toThrow(ConflictException);
    expect(repository.createPayment).not.toHaveBeenCalled();
  });

  it('does not mark MoMo payment as FAILED on pending result codes (1000, 7000, 9000)', async () => {
    process.env.BILLING_MOMO_PARTNER_CODE = 'MOMO_TEST';
    process.env.BILLING_MOMO_ACCESS_KEY = 'access';
    process.env.BILLING_MOMO_SECRET_KEY = 'secret';
    const { service, repository } = makeService();

    repository.findPaymentByProviderRef.mockResolvedValue({
      id: 'pay_momo',
      provider: 'MOMO',
      plan: 'PRO',
      interval: 'MONTHLY',
      amount: 690_000,
      status: 'PENDING',
    });

    for (const [idx, resultCode] of [1000, 7000, 9000].entries()) {
      repository.beginEvent.mockResolvedValueOnce({
        event: { id: `evt_pending_${idx}`, processedAt: null },
        isNew: true,
      });
      const base = {
        partnerCode: 'MOMO_TEST',
        orderId: 'order_momo_1',
        requestId: `req_${idx}`,
        amount: 690_000,
        orderInfo: 'Growth plan',
        orderType: 'momo_wallet',
        transId: 900000 + idx,
        resultCode,
        message: 'Pending',
        payType: 'qr',
        responseTime: 1700000000000 + idx,
        extraData: Buffer.from(
          JSON.stringify({ tenantId: 'tenant_1' }),
        ).toString('base64'),
      };
      const rawSignature = [
        `accessKey=access`,
        `amount=${base.amount}`,
        `extraData=${base.extraData}`,
        `message=${base.message}`,
        `orderId=${base.orderId}`,
        `orderInfo=${base.orderInfo}`,
        `orderType=${base.orderType}`,
        `partnerCode=${base.partnerCode}`,
        `payType=${base.payType}`,
        `requestId=${base.requestId}`,
        `responseTime=${base.responseTime}`,
        `resultCode=${base.resultCode}`,
        `transId=${base.transId}`,
      ].join('&');
      const signature = hmacSha256Hex('secret', rawSignature);

      await service.handleMomoWebhook({ ...base, signature });
    }

    expect(repository.setPaymentStatus).not.toHaveBeenCalled();
    expect(repository.activatePayment).not.toHaveBeenCalled();
    expect(repository.markEventProcessed).toHaveBeenCalledTimes(3);
  });

  it('begins the event before locking and threads the lock transaction through all writes', async () => {
    process.env.BILLING_STRIPE_SECRET_KEY = 'sk_test';
    process.env.BILLING_STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const { service, repository } = makeService();
    const order: string[] = [];
    const lockTx = { tx: 'lock' } as unknown as Prisma.TransactionClient;
    repository.beginEvent.mockImplementation(async () => {
      order.push('beginEvent');
      return { event: { id: 'be_lock', processedAt: null }, isNew: false };
    });
    repository.findPayment.mockResolvedValue({
      id: 'pay_1',
      provider: 'STRIPE',
      plan: 'PRO',
      interval: 'MONTHLY',
      amount: 2900,
      currency: 'USD',
      status: 'PENDING',
    });
    repository.activatePayment.mockResolvedValue({
      payment: { id: 'pay_1', status: 'PAID' },
    });
    const findEventById = vi
      .fn()
      .mockResolvedValueOnce({ id: 'be_lock', processedAt: null })
      .mockResolvedValueOnce({
        id: 'be_lock',
        processedAt: new Date(),
      });
    const runWithEventLock = vi.fn(
      async (
        _provider: string,
        _eventId: string,
        execute: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ) => {
        order.push('lock');
        return execute(lockTx);
      },
    );
    Object.assign(repository, { findEventById, runWithEventLock });

    const body = JSON.stringify({
      id: 'evt_lock',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_1',
          mode: 'subscription',
          payment_status: 'paid',
          amount_total: 2900,
          currency: 'usd',
          metadata: {
            tenantId: 'tenant_1',
            paymentId: 'pay_1',
            plan: 'PRO',
            interval: 'MONTHLY',
          },
        },
      },
    });
    const sign = (raw: string) => {
      const ts = Math.floor(Date.now() / 1000);
      return `t=${ts},v1=${hmacSha256Hex('whsec_test', `${ts}.${raw}`)}`;
    };

    const first = await service.handleStripeWebhook(
      Buffer.from(body),
      sign(body),
    );
    expect(first).toEqual({ received: true });
    expect(order).toEqual(['beginEvent', 'lock']);
    expect(findEventById).toHaveBeenCalledWith('be_lock', lockTx);
    expect(repository.findPayment).toHaveBeenCalledWith(
      'tenant_1',
      'pay_1',
      lockTx,
    );
    expect(repository.activatePayment).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: 'pay_1' }),
      lockTx,
    );
    expect(repository.markEventProcessed).toHaveBeenCalledWith(
      'be_lock',
      lockTx,
    );

    const second = await service.handleStripeWebhook(
      Buffer.from(body),
      sign(body),
    );
    expect(second).toEqual({ received: true, duplicate: true });
    expect(repository.activatePayment).toHaveBeenCalledTimes(1);
    expect(repository.markEventProcessed).toHaveBeenCalledTimes(1);
  });

  it('records webhook failures after the locked transaction rolls back', async () => {
    process.env.BILLING_STRIPE_SECRET_KEY = 'sk_test';
    process.env.BILLING_STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const { service, repository } = makeService();
    const order: string[] = [];
    const lockTx = { tx: 'rollback' } as unknown as Prisma.TransactionClient;
    repository.beginEvent.mockImplementation(async () => {
      order.push('beginEvent');
      return { event: { id: 'be_fail', processedAt: null }, isNew: true };
    });
    repository.findPayment.mockResolvedValue({
      id: 'pay_1',
      provider: 'STRIPE',
      plan: 'PRO',
      interval: 'MONTHLY',
      amount: 2900,
      currency: 'USD',
      status: 'PENDING',
    });
    repository.activatePayment.mockRejectedValue(new Error('activation failed'));
    const findEventById = vi
      .fn()
      .mockResolvedValue({ id: 'be_fail', processedAt: null });
    const runWithEventLock = vi.fn(
      async (
        _provider: string,
        _eventId: string,
        execute: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ) => {
        order.push('lock-start');
        try {
          return await execute(lockTx);
        } catch (error) {
          order.push('lock-rejected');
          throw error;
        }
      },
    );
    repository.markEventFailed.mockImplementation(async () => {
      order.push('markEventFailed');
    });
    Object.assign(repository, { findEventById, runWithEventLock });

    const body = JSON.stringify({
      id: 'evt_fail',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_2',
          mode: 'subscription',
          payment_status: 'paid',
          amount_total: 2900,
          currency: 'usd',
          metadata: {
            tenantId: 'tenant_1',
            paymentId: 'pay_1',
            plan: 'PRO',
            interval: 'MONTHLY',
          },
        },
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const signature = `t=${ts},v1=${hmacSha256Hex('whsec_test', `${ts}.${body}`)}`;

    await expect(
      service.handleStripeWebhook(Buffer.from(body), signature),
    ).rejects.toThrow('activation failed');
    expect(order).toEqual([
      'beginEvent',
      'lock-start',
      'lock-rejected',
      'markEventFailed',
    ]);
    expect(repository.markEventFailed).toHaveBeenCalledWith(
      'be_fail',
      'activation failed',
    );
    expect(repository.markEventProcessed).not.toHaveBeenCalled();
  });
});

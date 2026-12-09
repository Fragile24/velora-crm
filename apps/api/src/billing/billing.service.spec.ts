import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type { BillingRepository } from './billing.repository.js';
import { BillingService } from './billing.service.js';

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
    ).rejects.toThrow('Choose the Pro or Enterprise plan.');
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
});

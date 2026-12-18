import { BadGatewayException, Logger } from '@nestjs/common';
import type { BillingInterval } from '../../generated/prisma/client.js';
import { getBillingWebUrls, getStripeConfig } from '../billing.config.js';

const STRIPE_API = 'https://api.stripe.com/v1';
const stripeLogger = new Logger('StripeProvider');

interface StripeErrorPayload {
  error?: { message?: string };
}

async function stripeRequest<T>(
  path: string,
  body?: URLSearchParams,
  method?: 'GET' | 'POST' | 'DELETE',
): Promise<T> {
  const config = getStripeConfig();
  const response = await fetch(`${STRIPE_API}${path}`, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      ...(body
        ? { 'Content-Type': 'application/x-www-form-urlencoded' }
        : {}),
    },
    body: body?.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & StripeErrorPayload)
    | null;

  if (!response.ok || !payload) {
    stripeLogger.warn(
      `Stripe request ${path} failed (${response.status}): ${payload?.error?.message ?? 'unknown error'}`,
    );
    throw new BadGatewayException(
      'The card payment provider could not complete this request. Please try again.',
    );
  }

  return payload;
}

export interface StripeCheckoutInput {
  paymentId: string;
  tenantId: string;
  plan: string;
  interval: BillingInterval;
  amount: number;
  currency: string;
  productName: string;
  customerEmail?: string | null;
  customerId?: string | null;
}

export interface StripeCheckoutResult {
  id: string;
  url: string | null;
}

export async function createStripeCheckoutSession(
  input: StripeCheckoutInput,
): Promise<StripeCheckoutResult> {
  const urls = getBillingWebUrls();
  const form = new URLSearchParams();

  form.set('mode', 'subscription');
  form.set(
    'success_url',
    `${urls.webApp}/organization?tab=billing&checkout=stripe-success`,
  );
  form.set(
    'cancel_url',
    `${urls.webApp}/organization?tab=billing&checkout=stripe-cancel`,
  );
  form.set('client_reference_id', input.paymentId);
  if (input.customerId) form.set('customer', input.customerId);
  else if (input.customerEmail) {
    form.set('customer_email', input.customerEmail);
  }

  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', input.currency.toLowerCase());
  form.set('line_items[0][price_data][unit_amount]', String(input.amount));
  form.set('line_items[0][price_data][product_data][name]', input.productName);
  form.set(
    'line_items[0][price_data][recurring][interval]',
    input.interval === 'YEARLY' ? 'year' : 'month',
  );

  form.set('metadata[tenantId]', input.tenantId);
  form.set('metadata[plan]', input.plan);
  form.set('metadata[interval]', input.interval);
  form.set('metadata[paymentId]', input.paymentId);

  form.set('subscription_data[metadata][tenantId]', input.tenantId);
  form.set('subscription_data[metadata][plan]', input.plan);
  form.set('subscription_data[metadata][interval]', input.interval);
  form.set('subscription_data[metadata][paymentId]', input.paymentId);

  const session = await stripeRequest<{ id: string; url: string | null }>(
    '/checkout/sessions',
    form,
  );

  return { id: session.id, url: session.url };
}

export async function setStripeSubscriptionCancellation(
  subscriptionId: string,
  cancelAtPeriodEnd: boolean,
): Promise<void> {
  const form = new URLSearchParams();
  form.set('cancel_at_period_end', String(cancelAtPeriodEnd));
  await stripeRequest(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    form,
  );
}

export async function createStripePortalSession(
  customerId: string,
): Promise<{ url: string | null }> {
  const urls = getBillingWebUrls();
  const form = new URLSearchParams();
  form.set('customer', customerId);
  form.set('return_url', `${urls.webApp}/organization?tab=billing`);
  return stripeRequest<{ url: string | null }>('/billing_portal/sessions', form);
}

export async function cancelStripeSubscription(
  subscriptionId: string,
): Promise<void> {
  await stripeRequest(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    undefined,
    'DELETE',
  );
}

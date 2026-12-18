import {
  PLAN_CATALOG,
  isBillingInterval,
  isPaidPlan,
} from './billing.constants.js';
import {
  asNumber,
  asObject,
  asString,
  type JsonObject,
} from './billing.webhook.util.js';

export function resolveStripePlan(
  price: JsonObject,
  interval: unknown,
  fallbackPlan: unknown,
): string | null {
  const priceMetadata = asObject(price.metadata);
  const product = asObject(price.product);
  const productMetadata = asObject(product.metadata);
  for (const candidate of [
    priceMetadata.plan,
    productMetadata.plan,
    asString(price.lookup_key),
  ]) {
    if (isPaidPlan(candidate)) return candidate;
  }

  if (isBillingInterval(interval)) {
    const unitAmount = asNumber(price.unit_amount);
    const currency = asString(price.currency)?.toUpperCase();
    if (unitAmount !== null && currency) {
      const matched = (['PRO', 'ENTERPRISE'] as const).find(
        (plan) =>
          PLAN_CATALOG[plan].prices[currency as 'USD' | 'VND']?.[interval] ===
          unitAmount,
      );
      if (matched) return matched;
    }
  }

  return isPaidPlan(fallbackPlan) ? fallbackPlan : null;
}

# Plan Billing — Stripe, MoMo, and Bank Transfer

Workspace plans are billed through three channels:

| Channel | Type | Currency | Confirmation |
| --- | --- | --- | --- |
| Stripe Checkout | Recurring card subscription | `BILLING_STRIPE_CURRENCY` (default `usd`) | Stripe webhook |
| MoMo | One-time period purchase | VND | MoMo IPN webhook |
| Bank transfer | One-time period purchase | VND | Owner/admin confirms in the app |

Stripe owns renewals for card subscriptions. MoMo and bank transfers activate
or extend the plan for one period at a time; the workspace returns to Free when
the paid period ends.

## Configuration

All keys live in `apps/api/.env`. Providers stay disabled until their required
keys are present, and the Billing tab explains which methods are unavailable.
Secrets are never sent to the browser.

```dotenv
WEB_APP_URL=http://localhost:3000
API_PUBLIC_URL=http://localhost:4000

BILLING_STRIPE_SECRET_KEY=
BILLING_STRIPE_WEBHOOK_SECRET=
BILLING_STRIPE_CURRENCY=usd

BILLING_MOMO_PARTNER_CODE=
BILLING_MOMO_ACCESS_KEY=
BILLING_MOMO_SECRET_KEY=
BILLING_MOMO_API_URL=https://test-payment.momo.vn

BILLING_BANK_BIN=
BILLING_BANK_NAME=
BILLING_BANK_ACCOUNT_NUMBER=
BILLING_BANK_ACCOUNT_NAME=
```

Prices are defined in `apps/api/src/billing/billing.constants.ts`. Card prices
use the configured Stripe currency; MoMo and bank always charge the VND price.

## Stripe

1. Create a Stripe account and copy the secret key into
   `BILLING_STRIPE_SECRET_KEY`.
2. Add a webhook endpoint pointing at
   `${API_PUBLIC_URL}/api/billing/webhooks/stripe`.
3. Subscribe it to `checkout.session.completed`,
   `checkout.session.expired`, `customer.subscription.created`,
   `customer.subscription.updated`, and `customer.subscription.deleted`.
4. Copy the signing secret into `BILLING_STRIPE_WEBHOOK_SECRET`.

Checkout creates a subscription with the plan and interval stored in metadata.
Renewals, past-due states, and cancellations are mirrored from subscription
webhooks. "Manage card" opens the Stripe Billing Portal (enable it in the
Stripe dashboard first).

If Stripe does not support the configured presentment currency for recurring
prices, use `BILLING_STRIPE_CURRENCY=usd` (the default) and keep the VND prices
for MoMo and bank transfer.

## MoMo

1. Register a MoMo business account and open the sandbox at
   https://developers.momo.vn.
2. Copy the partner code, access key, and secret key into the matching
   `BILLING_MOMO_*` variables.
3. Point the IPN URL at `${API_PUBLIC_URL}/api/billing/webhooks/momo`. MoMo
   requires a public HTTPS address, so use a tunnel while developing.
4. Keep `BILLING_MOMO_API_URL=https://test-payment.momo.vn` for sandbox and
   switch it to `https://payment.momo.vn` in production.

Payments use `requestType=captureWallet`. The IPN signature is verified with
HMAC-SHA256 before any plan change, and repeated deliveries are ignored through
the `billing_events` table.

## Bank transfer (VietQR)

Set the bank BIN (for example `970436` for Vietcombank), account number,
account name, and display name. Each payment gets a short reference such as
`VL9A2B3C4D5E`; the transfer note is `VELORA <reference>`.

The Billing tab shows a VietQR image (served by `img.vietqr.io`), the amount,
account details, and the note. The customer sends the transfer and clicks
"I've transferred". An owner or admin then confirms or rejects it from the
payment history. Confirming activates the plan immediately; rejecting closes
the payment without changing the plan.

Bank reconciliation is manual. To automate it, add a provider callback that
matches the transfer note to `billing_payments.reference` and calls the same
confirm path.

## Permissions and audit

- `billing:read` — view the plan, prices, and payment history.
- `billing:manage` — start payments, confirm or reject transfers, cancel or
  resume a plan, and open the card portal.

Owners and admins receive both permissions. Existing system roles are backfilled
by the `20261209090000_add_billing` migration. Payment events are written to the
organization audit log and shown in the Audit tab.

## Safety properties

- Prices and amounts are chosen on the server; the client only sends a plan,
  interval, and provider.
- Stripe signatures are verified against the raw request body
  (`rawBody: true` in `main.ts`), and MoMo signatures use the documented
  canonical field order.
- Webhook deliveries are deduplicated in `billing_events` and failed deliveries
  are retried by the provider.
- Payment activation is claimed atomically, so repeated clicks or webhook
  retries cannot apply a payment twice.
- Billing records are protected by PostgreSQL row-level security; webhooks bind
  the tenant explicitly from signed provider metadata.

## Known limits

- Refunds and tax invoices are not implemented.
- A paid period ends only when billing is opened (`expireIfNeeded`) because the
  API has no scheduled job yet. Add a daily job to downgrade expired periods if
  plan access must be enforced elsewhere.
- Bank transfers require an owner or admin to confirm the transfer.

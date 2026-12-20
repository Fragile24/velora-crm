# Plan Billing — Stripe and Bank Transfer

Workspace plans are billed through two channels:

| Channel | Type | Currency | Confirmation |
| --- | --- | --- | --- |
| Stripe Checkout | Recurring card subscription | `BILLING_STRIPE_CURRENCY` (default `usd`) | Stripe webhook |
| Bank transfer | One-time period purchase | VND | Platform billing reviewer or phone-relay webhook |

Stripe owns renewals for card subscriptions. Bank transfers activate or extend
the plan for one period at a time; the workspace returns to Free when the paid
period ends.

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

BILLING_BANK_BIN=
BILLING_BANK_NAME=
BILLING_BANK_ACCOUNT_NUMBER=
BILLING_BANK_ACCOUNT_NAME=
BILLING_BANK_WEBHOOK_KEY=
```

Prices are defined in `apps/api/src/billing/billing.constants.ts`. Card prices
use the configured Stripe currency; bank transfers always charge the VND price.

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
for bank transfer.

## Bank transfer (VietQR)

Set the bank BIN (for example `970436` for Vietcombank), account number,
account name, and display name. Each payment gets a short reference such as
`VL9A2B3C4D5E`; the transfer note is `VELORA <reference>`.

The Billing tab shows a VietQR image (served by `img.vietqr.io`), the amount,
account details, and the note. The customer sends the transfer and clicks
"I've transferred". A configured billing reviewer (`BILLING_ADMIN_EMAILS` or
`PLATFORM_ADMIN_EMAILS`) can then confirm or reject it (from the workspace's
Billing tab or `/platform-admin`). Confirming activates the plan immediately;
rejecting closes the payment without changing the plan.

### Automatic confirmation from phone notifications (DIY relay)

For a single bank account on Android, a lightweight relay can forward Agribank
transaction notifications to `POST /api/billing/webhooks/bank`:

1. Set a random secret in `BILLING_BANK_WEBHOOK_KEY`, then restart the API.
2. On an Android phone with the Agribank app, install MacroDroid and grant it
   notification access. Keep the Agribank app signed in with balance-change
   notifications enabled.
3. Create a macro:
   - Trigger: **Notification received** → Agribank app → message contains `VND`
     (or `đ`).
   - Action: **HTTP request** → `POST`
     `https://<your-api-domain>/api/billing/webhooks/bank` (for local testing,
     use a tunnel or your PC's LAN URL).
   - Headers: `Content-Type: application/json` and
     `X-Velora-Webhook-Key: <BILLING_BANK_WEBHOOK_KEY>`.
   - Body (JSON):
     ```json
     {"accountNumber":"9704051028195496","transferType":"in","text":"{notification_message}"}
     ```
     Optionally add `"transactionId"` for exact deduplication, or structured
     `"amount"` and `"content"` fields. When `"transferType"` is omitted, the
     endpoint requires an explicit `+<amount> VND` credit marker in the text
     so outgoing transfers cannot accidentally activate a plan.
4. When a notification arrives, the endpoint checks the webhook key and account
   number, extracts the amount (preferring a `+amount VND` match) and the `VL...`
   reference from the notification text, rejects amount mismatches, deduplicates
   by transaction id (or a hash of the notification), and activates the payment
   atomically. Unrelated or outgoing notifications return `{"success": true}`
   without changing any plan.

This relay only runs for notifications delivered to that phone, so manual
reviewer confirmation remains available as a fallback. iOS does not expose other
apps' notifications to automations.

Bank reconciliation without any relay is manual. To automate it differently, add
a provider callback that matches the transfer note to
`billing_payments.reference` and calls the same confirm path.

## Payment receipts

When a payment is activated — through Stripe Checkout confirmation, manual bank
transfer review, the phone-relay bank webhook, or a platform-admin payment
resolution — the API emails a plain-text receipt via the configured SMTP
settings (`SMTP_*`). The receipt includes the workspace name, plan and interval,
amount and currency, payment method, payment reference, paid date, period end,
and billing link.

The email goes to the user who started the checkout (`created_by_id`), falling
back to an active workspace owner/admin. Receipts are attempted once per payment
using the `billing_payments.receipt_emailed_at` claim; if SMTP delivery fails,
the payment still activates, the failure is logged, and the claim is released.
Stripe subscription renewals are not yet emailed separately.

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
  (`rawBody: true` in `main.ts`).
- The bank relay webhook requires a constant-time checked API key header, verifies
  the receiving account and exact VND amount, and ignores outgoing or unrelated
  notifications.
- A tenant-safe `SECURITY DEFINER` resolver maps a bank-transfer reference to a
  payment without relaxing row-level security on `billing_payments`.
- Webhook deliveries are deduplicated in `billing_events` and failed deliveries
  are retried by the provider.
- Payment activation is claimed atomically, so repeated clicks or webhook
  retries cannot apply a payment twice.
- Billing records are protected by PostgreSQL row-level security; webhooks bind
  the tenant explicitly from signed provider metadata.

## Known limits

- Refunds and tax invoices are not implemented; payment receipts are plain-text
  confirmations and are not VAT e-invoices. Stripe subscription renewals are not
  yet emailed separately.
- Paid periods automatically expire and revert to Starter both on workspace entry (`TenantGuard`) and when opening billing (`BillingRepository.expireIfNeeded`).
- Bank transfers without the phone relay or another provider callback require a
  platform billing reviewer (`BILLING_ADMIN_EMAILS` or `PLATFORM_ADMIN_EMAILS`)
  to confirm the transfer.

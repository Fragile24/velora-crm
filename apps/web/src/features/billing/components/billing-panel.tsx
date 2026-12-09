"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { RefreshCwIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  cancelBillingSubscription,
  confirmBankTransfer,
  createBillingCheckout,
  createBillingPortal,
  fetchBillingOverview,
  markBankTransferSent,
  rejectBankTransfer,
  resumeBillingSubscription,
} from "../billing.api";
import { formatBillingDate } from "../billing.format";
import type {
  BankTransferInfo,
  BillingInterval,
  BillingOverview,
  BillingPayment,
  BillingPlanId,
  BillingProviderId,
} from "../billing.types";
import { BillingBankTransfer } from "./billing-bank-transfer";
import { BillingPaymentHistory } from "./billing-payment-history";
import { BillingPlanGrid } from "./billing-plan-grid";
import { BillingRejectDialog } from "./billing-reject-dialog";

const PAID_PLAN_IDS: readonly BillingPlanId[] = ["PRO", "ENTERPRISE"];

export function BillingPanel() {
  const { tenantSlug, can } = useTenant();
  const { locale } = useI18n();
  const searchParams = useSearchParams();
  const checkoutParam = searchParams.get("checkout");

  const canRead = can("billing:read");
  const canManage = can("billing:manage");

  const [overview, setOverview] = useState<BillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>("MONTHLY");
  const [busy, setBusy] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<BillingPayment | null>(
    null,
  );
  const [bankInfo, setBankInfo] = useState<BankTransferInfo | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!canRead) return;
    invalidateApiCache();
    try {
      const data = await fetchBillingOverview(tenantSlug);
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load billing details.",
      );
    } finally {
      setLoading(false);
    }
  }, [canRead, tenantSlug]);

  useEffect(() => {
    if (!canRead) return;
    let active = true;
    fetchBillingOverview(tenantSlug)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load billing details.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canRead, tenantSlug]);

  useEffect(() => {
    if (!checkoutParam || checkoutParam === "stripe-cancel") return;
    let attempts = 0;
    let cancelled = false;
    let timer: number | undefined;

    const tick = async () => {
      await load();
      attempts += 1;
      if (!cancelled && attempts < 6) {
        timer = window.setTimeout(() => void tick(), 4_000);
      }
    };

    timer = window.setTimeout(() => void tick(), 2_500);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [checkoutParam, load]);

  const startCheckout = async (
    planId: BillingPlanId,
    provider: BillingProviderId,
  ) => {
    setBusy(`${planId}:${provider}`);
    setError(null);
    setNotice(null);
    try {
      const result = await createBillingCheckout(tenantSlug, {
        plan: planId,
        interval,
        provider,
      });
      if (provider !== "BANK" && result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setActivePayment(result.payment);
      setBankInfo(result.bank);
      setNotice("Transfer the exact amount and keep the note unchanged.");
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start the payment.",
      );
    } finally {
      setBusy(null);
    }
  };

  const reportTransfer = async () => {
    if (!activePayment) return;
    setBusy("transfer");
    setError(null);
    try {
      const updated = await markBankTransferSent(
        tenantSlug,
        activePayment.id,
      );
      setActivePayment(updated);
      setNotice(
        "Transfer reported. An owner or admin will confirm it shortly.",
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update the payment.",
      );
    } finally {
      setBusy(null);
    }
  };

  const confirmTransfer = async (paymentId: string) => {
    setBusy(`confirm:${paymentId}`);
    setError(null);
    try {
      await confirmBankTransfer(tenantSlug, paymentId);
      toast.success("Transfer confirmed. The plan is active.");
      if (activePayment?.id === paymentId) {
        setActivePayment(null);
        setBankInfo(null);
      }
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not confirm the transfer.",
      );
    } finally {
      setBusy(null);
    }
  };

  const rejectTransfer = async () => {
    if (!rejectTarget) return;
    await rejectBankTransfer(tenantSlug, rejectTarget);
    setRejectTarget(null);
    setNotice("Transfer rejected. The plan was not changed.");
    await load();
  };

  const cancelPlan = async () => {
    setBusy("cancel");
    setError(null);
    try {
      const next = await cancelBillingSubscription(tenantSlug);
      setOverview(next);
      setNotice(
        "Your plan stays active until the end of the current period.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not change the plan.",
      );
    } finally {
      setBusy(null);
    }
  };

  const resumePlan = async () => {
    setBusy("resume");
    setError(null);
    try {
      const next = await resumeBillingSubscription(tenantSlug);
      setOverview(next);
      setNotice("Your plan will keep renewing.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not change the plan.",
      );
    } finally {
      setBusy(null);
    }
  };

  const openPortal = async () => {
    setBusy("portal");
    setError(null);
    try {
      const result = await createBillingPortal(tenantSlug);
      if (result.url) window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open card settings.",
      );
    } finally {
      setBusy(null);
    }
  };

  if (!canRead) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        You do not have access to plan and billing for this workspace.
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading plan and payments…
      </div>
    );
  }

  const currentPlan = overview?.plan ?? "FREE";
  const subscription = overview?.subscription ?? null;
  const planName =
    overview?.plans.find((plan) => plan.id === currentPlan)?.name ?? "Free";
  const periodEnd = formatBillingDate(
    subscription?.currentPeriodEnd ?? null,
    locale,
  );
  const message =
    notice ??
    (checkoutParam === "stripe-cancel"
      ? "Payment cancelled. No charge was made."
      : checkoutParam
        ? "Checking your payment. This can take a few seconds."
        : null);

  return (
    <div className="space-y-6">
      {message ? (
        <p className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
          {message}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      <section
        aria-label="Current plan"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Current plan</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {planName}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              {subscription?.status === "PAST_DUE"
                ? "The last payment failed. Update your card to keep the plan."
                : currentPlan === "FREE"
                  ? "Core CRM access for your whole workspace."
                  : periodEnd
                    ? subscription?.cancelAtPeriodEnd
                      ? `Access ends on ${periodEnd}.`
                      : `Renews on ${periodEnd}.`
                    : subscription?.hasCardSubscription
                      ? "Card subscription active."
                      : "Active."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => void load()}
              aria-label="Refresh billing details"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            >
              <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
            </Button>

            {canManage && subscription?.hasCardSubscription ? (
              <Button
                type="button"
                disabled={busy !== null}
                onClick={() => void openPortal()}
                className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {busy === "portal" ? "Opening…" : "Manage card"}
              </Button>
            ) : null}

            {canManage &&
            subscription &&
            PAID_PLAN_IDS.includes(currentPlan) ? (
              subscription?.cancelAtPeriodEnd ? (
                <Button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void resumePlan()}
                  className="inline-flex h-9 items-center rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {busy === "resume" ? "Saving…" : "Keep plan"}
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void cancelPlan()}
                  className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {busy === "cancel" ? "Saving…" : "Cancel at period end"}
                </Button>
              )
            ) : null}
          </div>
        </div>
      </section>

      {activePayment && bankInfo ? (
        <BillingBankTransfer
          bank={bankInfo}
          payment={activePayment}
          canManage={canManage}
          busy={busy === "transfer"}
          locale={locale}
          onTransferred={() => void reportTransfer()}
        />
      ) : null}

      {overview ? (
        <BillingPlanGrid
          plans={overview.plans}
          interval={interval}
          onIntervalChange={setInterval}
          providers={overview.providers}
          currentPlan={currentPlan}
          canManage={canManage}
          busy={busy}
          locale={locale}
          onCheckout={(planId, provider) =>
            void startCheckout(planId, provider)
          }
        />
      ) : null}

      {overview ? (
        <BillingPaymentHistory
          payments={overview.payments}
          canManage={canManage}
          busy={busy}
          locale={locale}
          onConfirm={(paymentId) => void confirmTransfer(paymentId)}
          onReject={(paymentId) => setRejectTarget(paymentId)}
        />
      ) : null}

      <BillingRejectDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        onConfirm={rejectTransfer}
      />
    </div>
  );
}

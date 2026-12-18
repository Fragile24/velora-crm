"use client";

import { toast } from "@ui-sdk/react/toast";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { invalidateApiCache, peekApiCache } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/i18n/error-messages";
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
import type {
  BankTransferInfo,
  BillingInterval,
  BillingOverview,
  BillingPayment,
  BillingPlanId,
  BillingPriceCurrency,
  BillingProviderId,
} from "../billing.types";

function isOpenBankPayment(payment: BillingPayment): boolean {
  return (
    payment.provider === "BANK" &&
    (payment.status === "PENDING" || payment.status === "AWAITING_REVIEW")
  );
}

function buildBankInfo(
  payment: BillingPayment,
  overview: BillingOverview,
): BankTransferInfo | null {
  const bank = overview.providers.bank;
  if (!bank.enabled || !bank.bin || !bank.accountNumber) return null;
  const memo = `VELORA ${payment.reference}`;
  const params = new URLSearchParams();
  params.set("amount", String(payment.amount));
  params.set("addInfo", memo);
  if (bank.accountName) params.set("accountName", bank.accountName);
  return {
    bankName: bank.bankName ?? "",
    accountName: bank.accountName ?? "",
    accountNumber: bank.accountNumber,
    bin: bank.bin,
    memo,
    qrUrl: `https://img.vietqr.io/image/${encodeURIComponent(
      bank.bin,
    )}-${encodeURIComponent(bank.accountNumber)}-compact2.png?${params.toString()}`,
    amount: payment.amount,
    currency: payment.currency,
  };
}
import { BillingBankTransfer } from "./billing-bank-transfer";
import { BillingComparisonTable } from "./billing-comparison-table";
import { BillingPaymentHistory } from "./billing-payment-history";
import { BillingPlanGrid } from "./billing-plan-grid";
import { BillingRejectDialog } from "./billing-reject-dialog";
import { BillingUsageCard } from "./billing-usage-card";
import { LegalFooterLinks } from "@/features/legal/components/legal-footer-links";

export function BillingPanel() {
  const { tenantSlug, activeTenant, can, refreshWorkspace } = useTenant();
  const { tr, locale } = useI18n();
  const searchParams = useSearchParams();
  const checkoutParam = searchParams.get("checkout");

  const canRead = can("billing:read");
  const canManage = can("billing:manage");

  const [overview, setOverview] = useState<BillingOverview | null>(
    () => peekApiCache<BillingOverview>("/api/billing", tenantSlug) ?? null,
  );
  const [rawLoading, setLoading] = useState(() => canRead && !overview);
  const loading = canRead && rawLoading;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>("MONTHLY");
  const [currencyOverride, setCurrencyOverride] =
    useState<BillingPriceCurrency | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<BillingPayment | null>(
    null,
  );
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);

  const syncOpenBankPayment = useCallback((data: BillingOverview) => {
    setActivePayment((previous) => {
      if (previous) {
        const updated = data.payments.find((item) => item.id === previous.id);
        if (updated) {
          return isOpenBankPayment(updated) ? updated : null;
        }
        if (previous.provider === "BANK" && previous.status === "PENDING") {
          return previous;
        }
      }
      return data.payments.find(isOpenBankPayment) ?? null;
    });
  }, []);

  const load = useCallback(async () => {
    if (!canRead) {
      setLoading(false);
      return;
    }
    invalidateApiCache(["/api/billing"]);
    try {
      const data = await fetchBillingOverview(tenantSlug);
      setOverview(data);
      syncOpenBankPayment(data);
      setError(null);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not load billing details.",
          "Không thể tải thông tin thanh toán.",
          locale,
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [canRead, locale, syncOpenBankPayment, tenantSlug]);

  useEffect(() => {
    if (!canRead) {
      return;
    }
    let active = true;
    fetchBillingOverview(tenantSlug)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        syncOpenBankPayment(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          getErrorMessage(
            err,
            "Could not load billing details.",
            "Không thể tải thông tin thanh toán.",
            locale,
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canRead, locale, syncOpenBankPayment, tenantSlug]);

  useEffect(() => {
    if (!checkoutParam || checkoutParam === "stripe-cancel") return;
    let attempts = 0;
    let cancelled = false;
    let timer: number | undefined;

    const tick = async () => {
      await load();
      await refreshWorkspace().catch(() => undefined);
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
  }, [checkoutParam, load, refreshWorkspace]);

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
      setNotice(
        tr(
          "Transfer the exact amount and keep the note unchanged.",
          "Chuyển đúng số tiền và giữ nguyên nội dung chuyển khoản.",
        ),
      );
      await load();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not start the payment.",
          "Không thể khởi tạo thanh toán.",
          locale,
        ),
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
        tr(
          "Transfer reported. Our billing team will confirm it shortly.",
          "Đã báo chuyển khoản. Bộ phận thanh toán sẽ xác nhận trong thời gian sớm nhất.",
        ),
      );
      await load();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not update the payment.",
          "Không thể cập nhật trạng thái thanh toán.",
          locale,
        ),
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
      toast.success(
        tr(
          "Transfer confirmed. The plan is active.",
          "Đã xác nhận chuyển khoản. Gói dịch vụ đã được kích hoạt.",
        ),
      );
      if (activePayment?.id === paymentId) {
        setActivePayment(null);
      }
      await load();
      await refreshWorkspace();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not confirm the transfer.",
          "Không thể xác nhận chuyển khoản.",
          locale,
        ),
      );
    } finally {
      setBusy(null);
    }
  };

  const rejectTransfer = async () => {
    if (!rejectTarget) return;
    await rejectBankTransfer(tenantSlug, rejectTarget);
    setRejectTarget(null);
    setNotice(
      tr(
        "Transfer rejected. The plan was not changed.",
        "Đã từ chối giao dịch chuyển khoản. Gói dịch vụ không thay đổi.",
      ),
    );
    await load();
  };

  const cancelPlan = async () => {
    setBusy("cancel");
    setError(null);
    try {
      const next = await cancelBillingSubscription(tenantSlug);
      setOverview(next);
      setNotice(
        tr(
          "Your plan stays active until the end of the current period.",
          "Gói của bạn vẫn duy trì đến hết chu kỳ hiện tại.",
        ),
      );
      await refreshWorkspace();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not change the plan.",
          "Không thể thay đổi gói dịch vụ.",
          locale,
        ),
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
      setNotice(
        tr(
          "Your plan will keep renewing.",
          "Gói dịch vụ của bạn sẽ tiếp tục gia hạn.",
        ),
      );
      await refreshWorkspace();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not change the plan.",
          "Không thể thay đổi gói dịch vụ.",
          locale,
        ),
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
        getErrorMessage(
          err,
          "Could not open card settings.",
          "Không thể mở cổng quản lý thẻ.",
          locale,
        ),
      );
    } finally {
      setBusy(null);
    }
  };

  if (!canRead) {
    return (
      <div className="rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-8 text-center text-sm text-[var(--text-muted)]">
        {tr(
          "You do not have access to plan and billing for this workspace.",
          "Bạn không có quyền xem gói dịch vụ và thanh toán của không gian làm việc này.",
        )}
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <div className="rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-10 text-center text-sm text-[var(--text-muted)]">
        {tr("Loading plan and usage…", "Đang tải gói dịch vụ và mức sử dụng…")}
      </div>
    );
  }

  const currentPlan = overview?.plan ?? "FREE";
  const currentPlanDef =
    overview?.plans.find((plan) => plan.id === currentPlan) ?? null;
  const displayCurrency: BillingPriceCurrency =
    currencyOverride ??
    (activeTenant?.defaultCurrency === "VND" || locale === "vi"
      ? "VND"
      : "USD");
  const hasActiveCardSubscription = Boolean(
    overview?.subscription?.hasCardSubscription &&
      overview.subscription.status !== "CANCELED",
  );
  const message =
    notice ??
    (checkoutParam === "stripe-cancel"
      ? tr(
          "Payment cancelled. No charge was made.",
          "Đã hủy thanh toán. Không có khoản phí nào được thu.",
        )
      : checkoutParam
        ? tr(
            "Checking your payment. This can take a few seconds.",
            "Đang kiểm tra trạng thái thanh toán. Quá trình này có thể mất vài giây.",
          )
        : null);

  const bankInfo =
    activePayment && overview
      ? buildBankInfo(activePayment, overview)
      : null;

  return (
    <div className="space-y-6">
      {message ? (
        <p className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm text-[var(--accent-text)]">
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

      {overview ? (
        <BillingUsageCard
          currentPlan={currentPlan}
          planName={overview.planName}
          planDefinition={currentPlanDef}
          subscription={overview.subscription}
          usage={overview.usage}
          canManage={canManage}
          busy={busy}
          locale={locale}
          onRefresh={() => void load()}
          onOpenPortal={() => void openPortal()}
          onCancelPlan={() => void cancelPlan()}
          onResumePlan={() => void resumePlan()}
        />
      ) : null}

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
          currency={displayCurrency}
          onCurrencyChange={setCurrencyOverride}
          providers={overview.providers}
          currentPlan={currentPlan}
          hasActiveCardSubscription={hasActiveCardSubscription}
          canManage={canManage}
          busy={busy}
          locale={locale}
          onCheckout={(planId, provider) =>
            void startCheckout(planId, provider)
          }
          onOpenPortal={() => void openPortal()}
        />
      ) : null}

      {overview ? (
        <BillingComparisonTable
          plans={overview.plans}
          currentPlan={currentPlan}
          interval={interval}
          currency={displayCurrency}
          locale={locale}
        />
      ) : null}

      {overview ? (
        <BillingPaymentHistory
          payments={overview.payments}
          canReview={Boolean(canManage && overview.canReviewBankTransfers)}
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

      <footer className="border-t border-[var(--border-subtle)] pt-4">
        <LegalFooterLinks showEntityLine />
      </footer>
    </div>
  );
}

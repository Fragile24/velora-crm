"use client";

import { Button } from "@ui-sdk/react/button";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  billingStatusClass,
  formatBillingAmount,
  formatBillingDate,
  getBillingProviderLabel,
  getBillingStatusLabel,
  PLAN_LABELS,
} from "../billing.format";
import type { BillingPayment } from "../billing.types";

interface BillingPaymentHistoryProps {
  payments: BillingPayment[];
  canReview: boolean;
  busy: string | null;
  locale?: string;
  onConfirm: (paymentId: string) => void;
  onReject: (paymentId: string) => void;
}

function formatPaymentDescription(
  payment: BillingPayment,
  locale: string,
): string {
  const planLabel = PLAN_LABELS[payment.plan];
  if (locale === "vi") {
    if (!payment.description) {
      return `Gói ${planLabel}`;
    }
    const match = /^(.+?)\s+plan,\s+(monthly|yearly)$/i.exec(
      payment.description.trim(),
    );
    if (match) {
      const [, matchedPlan, matchedInterval] = match;
      const intervalVi =
        matchedInterval.toLowerCase() === "yearly" ? "theo năm" : "theo tháng";
      return `Gói ${matchedPlan}, ${intervalVi}`;
    }
    return payment.description;
  }
  return payment.description ?? `${planLabel} plan`;
}

export function BillingPaymentHistory({
  payments,
  canReview,
  busy,
  locale,
  onConfirm,
  onReject,
}: BillingPaymentHistoryProps) {
  const { tr, locale: ctxLocale } = useI18n();
  const activeLocale = locale ?? ctxLocale;

  return (
    <section
      aria-label={tr("Payment history", "Lịch sử thanh toán")}
      className="crm-deferred-section space-y-3"
    >
      <div>
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {tr("Payment history", "Lịch sử thanh toán")}
        </h2>
        <p className="mt-0.5 text-sm text-[var(--text-muted)]">
          {tr(
            "Recent charges and transfers for this workspace.",
            "Các khoản thanh toán và chuyển khoản gần đây của không gian làm việc này.",
          )}
        </p>
      </div>

      <div className="crm-surface-card overflow-hidden rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)]">
        <div className="crm-table-wrapper">
          <table className="crm-table">
            <thead>
              <tr>
                <th scope="col">{tr("Date", "Ngày")}</th>
                <th scope="col">{tr("Description", "Mô tả")}</th>
                <th scope="col">{tr("Method", "Phương thức")}</th>
                <th scope="col" className="text-right">
                  {tr("Amount", "Số tiền")}
                </th>
                <th scope="col">{tr("Status", "Trạng thái")}</th>
                {canReview ? (
                  <th scope="col" className="w-40 text-right">
                    {tr("Actions", "Thao tác")}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td
                    colSpan={canReview ? 6 : 5}
                    className="py-10 text-center text-sm text-[var(--text-muted)]"
                  >
                    {tr(
                      "No payments yet. Your first paid plan will appear here.",
                      "Chưa có giao dịch thanh toán nào. Giao dịch đầu tiên sẽ hiển thị tại đây.",
                    )}
                  </td>
                </tr>
              ) : (
                payments.map((payment) => {
                  const reviewable =
                    canReview &&
                    payment.provider === "BANK" &&
                    (payment.status === "PENDING" ||
                      payment.status === "AWAITING_REVIEW");
                  return (
                    <tr key={payment.id}>
                      <td className="whitespace-nowrap text-sm text-[var(--text-muted)]">
                        {formatBillingDate(payment.createdAt, activeLocale) ??
                          "—"}
                      </td>
                      <td className="text-sm text-[var(--text-primary)]">
                        {formatPaymentDescription(payment, activeLocale)}
                        <span className="ml-2 font-mono text-xs text-[var(--text-muted)]">
                          {payment.reference}
                        </span>
                      </td>
                      <td className="text-sm text-[var(--text-secondary)]">
                        {getBillingProviderLabel(payment.provider, activeLocale)}
                      </td>
                      <td className="whitespace-nowrap text-right text-sm font-medium text-[var(--text-primary)] tabular-nums">
                        {formatBillingAmount(
                          payment.amount,
                          payment.currency,
                          activeLocale,
                        )}
                      </td>
                      <td>
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${billingStatusClass(
                            payment.status,
                          )}`}
                        >
                          {getBillingStatusLabel(payment.status, activeLocale)}
                        </span>
                      </td>
                      {canReview ? (
                        <td className="text-right">
                          {reviewable ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                disabled={busy !== null}
                                onClick={() => onConfirm(payment.id)}
                                className="inline-flex h-7 items-center rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                              >
                                {busy === `confirm:${payment.id}`
                                  ? tr("Saving…", "Đang lưu…")
                                  : tr("Confirm", "Xác nhận")}
                              </Button>
                              <Button
                                type="button"
                                disabled={busy !== null}
                                onClick={() => onReject(payment.id)}
                                className="inline-flex h-7 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-60"
                              >
                                {busy === `reject:${payment.id}`
                                  ? tr("Saving…", "Đang lưu…")
                                  : tr("Reject", "Từ chối")}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

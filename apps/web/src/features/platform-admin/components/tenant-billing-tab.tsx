"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  overridePlatformTenantPlan,
  resolvePlatformTenantPayment,
} from "../platform-admin.api";
import type {
  BillingIntervalCode,
  BillingSubStatusCode,
  PlatformTenantDetail,
  TenantPlanCode,
} from "../platform-admin.types";

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function formatMoney(amount: number, currency: string): string {
  if (currency === "VND") {
    return `${amount.toLocaleString("vi-VN")} ₫`;
  }
  return `$${(amount / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface TenantBillingTabProps {
  detail: PlatformTenantDetail;
  canManagePlan?: boolean;
  onDetailUpdated: (next: PlatformTenantDetail) => void;
}

export function TenantBillingTab({
  detail,
  canManagePlan = true,
  onDetailUpdated,
}: TenantBillingTabProps) {
  const { locale } = useI18n();
  const isVi = locale === "vi";

  const [plan, setPlan] = useState<TenantPlanCode>(detail.tenant.plan);
  const [interval, setInterval] = useState<BillingIntervalCode>(
    detail.subscription?.interval ?? "MONTHLY",
  );
  const [subStatus, setSubStatus] = useState<BillingSubStatusCode>(
    detail.subscription?.status ?? (detail.tenant.plan === "FREE" ? "CANCELED" : "ACTIVE"),
  );
  const [periodEnd, setPeriodEnd] = useState(
    toDateInputValue(detail.subscription?.currentPeriodEnd),
  );
  const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(
    detail.subscription?.cancelAtPeriodEnd ?? false,
  );
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setPlan(detail.tenant.plan);
    setInterval(detail.subscription?.interval ?? "MONTHLY");
    setSubStatus(
      detail.subscription?.status ??
        (detail.tenant.plan === "FREE" ? "CANCELED" : "ACTIVE"),
    );
    setPeriodEnd(toDateInputValue(detail.subscription?.currentPeriodEnd));
    setCancelAtPeriodEnd(detail.subscription?.cancelAtPeriodEnd ?? false);
  }, [
    detail.tenant.id,
    detail.tenant.plan,
    detail.subscription?.interval,
    detail.subscription?.status,
    detail.subscription?.currentPeriodEnd,
    detail.subscription?.cancelAtPeriodEnd,
  ]);

  const effectiveSubStatus: BillingSubStatusCode =
    plan === "FREE" ? "CANCELED" : subStatus === "CANCELED" ? "ACTIVE" : subStatus;

  const handlePlanSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await overridePlatformTenantPlan(detail.tenant.id, {
        plan,
        interval: plan === "FREE" ? null : interval,
        status: effectiveSubStatus,
        currentPeriodEnd:
          plan === "FREE" || !periodEnd
            ? null
            : new Date(`${periodEnd}T23:59:59.000Z`).toISOString(),
        cancelAtPeriodEnd: plan === "FREE" ? false : cancelAtPeriodEnd,
        reason: reason.trim() || undefined,
      });
      onDetailUpdated(updated);
      setReason("");
      setNotice(
        isVi
          ? "Đã cập nhật gói và đăng ký cho không gian làm việc."
          : "Plan and subscription updated.",
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not override workspace plan.",
          "Không thể cập nhật gói dịch vụ.",
          locale,
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResolvePayment = async (
    paymentId: string,
    status: "PAID" | "FAILED" | "CANCELLED",
  ) => {
    setResolvingId(paymentId);
    setError(null);
    setNotice(null);
    try {
      const updated = await resolvePlatformTenantPayment(
        detail.tenant.id,
        paymentId,
        { status, reason: reason.trim() || undefined },
      );
      onDetailUpdated(updated);
      setNotice(
        isVi
          ? `Đã cập nhật trạng thái thanh toán sang ${status}.`
          : `Payment marked as ${status}.`,
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not resolve payment.",
          "Không thể xử lý giao dịch thanh toán.",
          locale,
        ),
      );
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      {canManagePlan ? (
      <form onSubmit={handlePlanSubmit} className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {isVi ? "Ghi đè gói dịch vụ & chu kỳ" : "Plan & subscription override"}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {isVi
              ? "Cấp gói trực tiếp, gia hạn chu kỳ hoặc đồng bộ lại gói khi có lỗi thanh toán."
              : "Grant a plan, extend a billing period, or recover from a billing sync issue."}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Gói dịch vụ" : "Plan"}</span>
            <select
              value={plan}
              onChange={(e) => {
                const next = e.target.value as TenantPlanCode;
                setPlan(next);
                if (next === "FREE") {
                  setSubStatus("CANCELED");
                } else if (subStatus === "CANCELED") {
                  setSubStatus("ACTIVE");
                }
              }}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="FREE">
                {isVi ? "Starter (Miễn phí)" : "Starter (FREE)"}
              </option>
              <option value="PRO">
                {isVi ? "Growth (Chuyên nghiệp)" : "Growth (PRO)"}
              </option>
              <option value="ENTERPRISE">
                {isVi ? "Scale (Doanh nghiệp)" : "Scale (ENTERPRISE)"}
              </option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Chu kỳ" : "Billing interval"}</span>
            <select
              disabled={plan === "FREE"}
              value={interval}
              onChange={(e) =>
                setInterval(e.target.value as BillingIntervalCode)
              }
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              <option value="MONTHLY">{isVi ? "Hàng tháng" : "Monthly"}</option>
              <option value="YEARLY">{isVi ? "Hàng năm" : "Yearly"}</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Trạng thái đăng ký" : "Subscription status"}</span>
            <select
              disabled={plan === "FREE"}
              value={effectiveSubStatus}
              onChange={(e) =>
                setSubStatus(e.target.value as BillingSubStatusCode)
              }
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)] disabled:opacity-50"
            >
              <option value="ACTIVE">
                {isVi ? "Đang hoạt động (ACTIVE)" : "Active (ACTIVE)"}
              </option>
              <option value="PAST_DUE">
                {isVi ? "Quá hạn thanh toán (PAST_DUE)" : "Past due (PAST_DUE)"}
              </option>
              {plan === "FREE" ? (
                <option value="CANCELED">
                  {isVi ? "Đã hủy (CANCELED)" : "Canceled (CANCELED)"}
                </option>
              ) : null}
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>
              {isVi
                ? "Ngày hết hạn (để trống = mặc định theo chu kỳ)"
                : "Period end date (blank = default interval)"}
            </span>
            <input
              type="date"
              disabled={plan === "FREE"}
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)] disabled:opacity-50"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            disabled={plan === "FREE"}
            checked={cancelAtPeriodEnd}
            onChange={(e) => setCancelAtPeriodEnd(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-control)]"
          />
          <span>
            {isVi
              ? "Tự động hủy vào cuối chu kỳ"
              : "Cancel automatically at period end"}
          </span>
        </label>

        <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
          <span>{isVi ? "Ghi chú / Lý do" : "Reason (audit log)"}</span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isVi
                ? "Ví dụ: Cấp gói dùng thử 30 ngày cho khách hàng"
                : "e.g. 30-day courtesy upgrade for migration"
            }
            className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {saving
              ? isVi
                ? "Đang áp dụng…"
                : "Applying…"
              : isVi
                ? "Áp dụng gói dịch vụ"
                : "Apply plan override"}
          </button>
        </div>
      </form>
      ) : null}

      {/* Payments Table */}
      <section className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {isVi ? "Giao dịch thanh toán gần đây" : "Recent payments"}
        </h3>

        {detail.payments.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            {isVi
              ? "Chưa có giao dịch thanh toán nào."
              : "No payments recorded for this workspace."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">
                    {isVi ? "Mã tham chiếu" : "Reference"}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {isVi ? "Gói" : "Plan"}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {isVi ? "Số tiền" : "Amount"}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {isVi ? "Trạng thái" : "Status"}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {isVi ? "Thao tác" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {detail.payments.map((payment) => {
                  const canResolve =
                    payment.provider === "BANK" &&
                    (payment.status === "PENDING" ||
                      payment.status === "AWAITING_REVIEW");
                  const busy = resolvingId === payment.id;
                  return (
                    <tr key={payment.id}>
                      <td className="px-3 py-2.5 font-mono text-[var(--text-primary)]">
                        {payment.reference}
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {payment.provider} ·{" "}
                          {new Date(payment.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                        {payment.plan} ({payment.interval})
                      </td>
                      <td className="px-3 py-2.5 font-medium tabular-nums text-[var(--text-primary)]">
                        {formatMoney(payment.amount, payment.currency)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)]">
                        {payment.status}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {canResolve ? (
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolvePayment(payment.id, "PAID")
                              }
                              className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              {isVi ? "Xác nhận đã thu" : "Mark paid"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolvePayment(payment.id, "FAILED")
                              }
                              className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              {isVi ? "Từ chối" : "Reject"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolvePayment(
                                  payment.id,
                                  "CANCELLED",
                                )
                              }
                              className="rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-50"
                            >
                              {isVi ? "Hủy" : "Cancel"}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

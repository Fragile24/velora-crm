"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ui-sdk/react/meter";
import { RefreshCwIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  formatBillingDate,
  formatStorageBytes,
  PLAN_LABELS,
} from "../billing.format";
import type {
  BillingPlan,
  BillingPlanId,
  BillingSubscription,
  WorkspaceUsage,
} from "../billing.types";

interface BillingUsageCardProps {
  currentPlan: BillingPlanId;
  planName: string;
  planDefinition: BillingPlan | null;
  subscription: BillingSubscription | null;
  usage: WorkspaceUsage;
  canManage: boolean;
  busy: string | null;
  locale?: string;
  onRefresh: () => void;
  onOpenPortal: () => void;
  onCancelPlan: () => void;
  onResumePlan: () => void;
}

type TranslateFn = (en: string, vi: string) => string;

const PAID_PLAN_IDS: readonly BillingPlanId[] = ["PRO", "ENTERPRISE"];

function resolveTone(value: number, max: number): "normal" | "warn" | "danger" {
  if (max <= 0) return "normal";
  const ratio = value / max;
  if (ratio >= 1) return "danger";
  if (ratio >= 0.85) return "warn";
  return "normal";
}

interface QuotaRowProps {
  label: string;
  used: number;
  limit: number | null;
  usedText: string;
  limitText: string;
  helperText?: string;
  tr: TranslateFn;
}

function QuotaRow({
  label,
  used,
  limit,
  usedText,
  limitText,
  helperText,
  tr,
}: QuotaRowProps) {
  if (limit === null) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-[var(--text-primary)]">{label}</span>
          <span className="tabular-nums text-[var(--text-muted)]">
            {usedText} · {tr("Unlimited", "Không giới hạn")}
          </span>
        </div>
        {helperText ? (
          <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
        ) : null}
      </div>
    );
  }

  if (limit === 0) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-[var(--text-primary)]">{label}</span>
          <span className="text-xs text-[var(--text-muted)]">
            {tr("Built-in dashboards only", "Chỉ bảng điều khiển mặc định")}
          </span>
        </div>
        {helperText ? (
          <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
        ) : null}
      </div>
    );
  }

  const tone = resolveTone(used, limit);

  return (
    <div className="space-y-1.5">
      <Meter
        value={used}
        min={0}
        max={limit}
        getValueLabel={() =>
          tr(
            `${usedText} of ${limitText} ${label.toLowerCase()} used`,
            `Đã dùng ${usedText} trên ${limitText} ${label.toLowerCase()}`,
          )
        }
        className="space-y-1.5"
      >
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <MeterLabel className="font-medium text-[var(--text-primary)]">
            {label}
          </MeterLabel>
          <div className="flex items-center gap-2">
            {tone === "danger" ? (
              <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700">
                {tr("Limit reached", "Đã đạt giới hạn")}
              </span>
            ) : tone === "warn" ? (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                {tr("Near limit", "Gần đạt giới hạn")}
              </span>
            ) : null}
            <MeterValue className="tabular-nums text-[var(--text-secondary)]">
              {usedText} / {limitText}
            </MeterValue>
          </div>
        </div>
        <MeterTrack className="billing-meter-track">
          <MeterIndicator
            data-tone={tone}
            className="billing-meter-indicator"
          />
        </MeterTrack>
      </Meter>
      {helperText ? (
        <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}

export function BillingUsageCard({
  currentPlan,
  planName,
  planDefinition,
  subscription,
  usage,
  canManage,
  busy,
  locale,
  onRefresh,
  onOpenPortal,
  onCancelPlan,
  onResumePlan,
}: BillingUsageCardProps) {
  const { tr, locale: ctxLocale } = useI18n();
  const activeLocale = locale ?? ctxLocale;
  const numberLocale = activeLocale === "vi" ? "vi-VN" : "en-US";
  const periodEnd = formatBillingDate(
    subscription?.currentPeriodEnd ?? null,
    activeLocale,
  );
  const resolvedName = planName || PLAN_LABELS[currentPlan];
  const limits = planDefinition?.limits ?? {
    maxMembers: 3,
    maxRecords: 500,
    maxStorageBytes: 25 * 1024 * 1024,
    maxCustomDashboards: 0,
  };

  const memberHelper =
    usage.pendingInvitations > 0
      ? tr(
          `${usage.activeMembers} active, ${usage.pendingInvitations} pending ${usage.pendingInvitations === 1 ? "invitation" : "invitations"}`,
          `${usage.activeMembers} đang hoạt động, ${usage.pendingInvitations} lời mời đang chờ`,
        )
      : undefined;

  return (
    <section
      aria-label={tr("Current plan and usage", "Gói hiện tại và mức sử dụng")}
      className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {tr("Current plan", "Gói hiện tại")}
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              {resolvedName}
            </h2>
            {subscription?.status === "PAST_DUE" ? (
              <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                {tr("Past due", "Quá hạn thanh toán")}
              </span>
            ) : null}
            {subscription?.cancelAtPeriodEnd ? (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                {tr("Cancels at period end", "Hủy vào cuối chu kỳ")}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            {subscription?.status === "PAST_DUE"
              ? tr(
                  "The last payment failed. Update your card to keep this plan.",
                  "Lần thanh toán gần nhất thất bại. Hãy cập nhật thẻ để giữ gói hiện tại.",
                )
              : currentPlan === "FREE"
                ? tr(
                    "Core CRM for small teams. Upgrade anytime for more seats, records, and modules.",
                    "CRM cốt lõi cho nhóm nhỏ. Nâng cấp bất cứ lúc nào để mở rộng thành viên, bản ghi và tính năng.",
                  )
                : periodEnd
                  ? subscription?.cancelAtPeriodEnd
                    ? tr(
                        `Access reverts to Starter on ${periodEnd}.`,
                        `Quyền truy cập sẽ chuyển về gói Starter vào ${periodEnd}.`,
                      )
                    : tr(`Renews on ${periodEnd}.`, `Gia hạn vào ${periodEnd}.`)
                  : subscription?.hasCardSubscription
                    ? tr(
                        "Card subscription active.",
                        "Gói thanh toán qua thẻ đang hoạt động.",
                      )
                    : tr(
                        "Active workspace plan.",
                        "Gói không gian làm việc đang hoạt động.",
                      )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={onRefresh}
            aria-label={tr(
              "Refresh billing details",
              "Làm mới thông tin thanh toán",
            )}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          {canManage && subscription?.hasCardSubscription ? (
            <Button
              type="button"
              disabled={busy !== null}
              onClick={onOpenPortal}
              className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-60"
            >
              {busy === "portal"
                ? tr("Opening…", "Đang mở…")
                : tr("Manage card", "Quản lý thẻ")}
            </Button>
          ) : null}

          {canManage &&
          subscription &&
          subscription.hasCardSubscription &&
          subscription.status !== "CANCELED" &&
          PAID_PLAN_IDS.includes(currentPlan) ? (
            subscription.cancelAtPeriodEnd ? (
              <Button
                type="button"
                disabled={busy !== null}
                onClick={onResumePlan}
                className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {busy === "resume"
                  ? tr("Saving…", "Đang lưu…")
                  : tr("Keep plan", "Giữ gói")}
              </Button>
            ) : (
              <Button
                type="button"
                disabled={busy !== null}
                onClick={onCancelPlan}
                className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-60"
              >
                {busy === "cancel"
                  ? tr("Saving…", "Đang lưu…")
                  : tr("Cancel at period end", "Hủy cuối chu kỳ")}
              </Button>
            )
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-x-8 gap-y-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
        <QuotaRow
          label={tr("Team members", "Thành viên")}
          used={usage.members}
          limit={limits.maxMembers}
          usedText={usage.members.toLocaleString(numberLocale)}
          limitText={limits.maxMembers?.toLocaleString(numberLocale) ?? ""}
          helperText={memberHelper}
          tr={tr}
        />
        <QuotaRow
          label={tr("CRM records", "Bản ghi CRM")}
          used={usage.records}
          limit={limits.maxRecords}
          usedText={usage.records.toLocaleString(numberLocale)}
          limitText={limits.maxRecords?.toLocaleString(numberLocale) ?? ""}
          helperText={tr(
            "Leads, contacts, accounts, and deals combined",
            "Tổng khách hàng tiềm năng, liên hệ, tổ chức và cơ hội",
          )}
          tr={tr}
        />
        <QuotaRow
          label={tr("Document storage", "Lưu trữ tài liệu")}
          used={usage.storageBytes}
          limit={limits.maxStorageBytes}
          usedText={formatStorageBytes(usage.storageBytes)}
          limitText={
            limits.maxStorageBytes !== null
              ? formatStorageBytes(limits.maxStorageBytes)
              : ""
          }
          tr={tr}
        />
        <QuotaRow
          label={tr(
            "Custom analytics dashboards",
            "Bảng điều khiển phân tích tùy chỉnh",
          )}
          used={usage.customDashboards}
          limit={limits.maxCustomDashboards}
          usedText={usage.customDashboards.toLocaleString(numberLocale)}
          limitText={
            limits.maxCustomDashboards?.toLocaleString(numberLocale) ?? ""
          }
          helperText={
            limits.maxCustomDashboards === 0
              ? tr(
                  "Available on Growth and Scale plans",
                  "Có sẵn trên gói Growth và Scale",
                )
              : undefined
          }
          tr={tr}
        />
      </div>
    </section>
  );
}

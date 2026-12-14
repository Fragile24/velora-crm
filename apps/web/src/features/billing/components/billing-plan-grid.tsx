"use client";

import { Button } from "@ui-sdk/react/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  CheckIcon,
  CreditCardIcon,
  LandmarkIcon,
  SmartphoneIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  formatBillingAmount,
  formatStorageBytes,
  getLocalizedPlanCopy,
} from "../billing.format";
import type {
  BillingInterval,
  BillingPlan,
  BillingPlanId,
  BillingPriceCurrency,
  BillingProviders,
  BillingProviderId,
} from "../billing.types";

interface BillingPlanGridProps {
  plans: BillingPlan[];
  interval: BillingInterval;
  onIntervalChange: (next: BillingInterval) => void;
  currency: BillingPriceCurrency;
  onCurrencyChange: (next: BillingPriceCurrency) => void;
  providers: BillingProviders;
  currentPlan: BillingPlanId;
  hasActiveCardSubscription: boolean;
  canManage: boolean;
  busy: string | null;
  locale?: string;
  onCheckout: (plan: BillingPlanId, provider: BillingProviderId) => void;
  onOpenPortal: () => void;
}

type TranslateFn = (en: string, vi: string) => string;

const PLAN_RANK: Record<BillingPlanId, number> = {
  FREE: 0,
  PRO: 1,
  ENTERPRISE: 2,
};

const METHODS: readonly {
  provider: BillingProviderId;
  icon: typeof CreditCardIcon;
}[] = [
  { provider: "STRIPE", icon: CreditCardIcon },
  { provider: "MOMO", icon: SmartphoneIcon },
  { provider: "BANK", icon: LandmarkIcon },
];

function getMethodLabel(
  provider: BillingProviderId,
  direction: "upgrade" | "same" | "switch",
  hasActiveCardSubscription: boolean,
  tr: TranslateFn,
): string {
  if (provider === "STRIPE") {
    if (hasActiveCardSubscription) {
      return tr("Manage in card portal", "Quản lý tại cổng thẻ");
    }
    if (direction === "upgrade") {
      return tr("Upgrade by card", "Nâng cấp bằng thẻ");
    }
    if (direction === "same") {
      return tr("Switch to card billing", "Chuyển sang thanh toán thẻ");
    }
    return tr("Switch by card", "Đổi gói bằng thẻ");
  }
  if (provider === "MOMO") {
    if (direction === "upgrade") {
      return tr("Upgrade with MoMo", "Nâng cấp qua MoMo");
    }
    if (direction === "same") {
      return tr("Extend with MoMo", "Gia hạn qua MoMo");
    }
    return tr("Switch with MoMo", "Đổi gói qua MoMo");
  }
  if (direction === "upgrade") {
    return tr("Upgrade via bank transfer", "Nâng cấp qua chuyển khoản");
  }
  if (direction === "same") {
    return tr("Extend via bank transfer", "Gia hạn qua chuyển khoản");
  }
  return tr("Switch via bank transfer", "Đổi gói qua chuyển khoản");
}

function formatLimitLine(
  plan: BillingPlan,
  numLocale: string,
  tr: TranslateFn,
): string {
  const members =
    plan.limits.maxMembers === null
      ? tr("Unlimited seats", "Không giới hạn thành viên")
      : tr(
          `${plan.limits.maxMembers} seats`,
          `${plan.limits.maxMembers} thành viên`,
        );
  const records =
    plan.limits.maxRecords === null
      ? tr("Unlimited records", "Không giới hạn bản ghi")
      : tr(
          `${plan.limits.maxRecords.toLocaleString(numLocale)} records`,
          `${plan.limits.maxRecords.toLocaleString(numLocale)} bản ghi`,
        );
  const storage =
    plan.limits.maxStorageBytes === null
      ? tr("Unlimited storage", "Lưu trữ không giới hạn")
      : formatStorageBytes(plan.limits.maxStorageBytes);
  return `${members} · ${records} · ${storage}`;
}

export function BillingPlanGrid({
  plans,
  interval,
  onIntervalChange,
  currency,
  onCurrencyChange,
  providers,
  currentPlan,
  hasActiveCardSubscription,
  canManage,
  busy,
  locale,
  onCheckout,
  onOpenPortal,
}: BillingPlanGridProps) {
  const { tr, locale: ctxLocale } = useI18n();
  const activeLocale = locale ?? ctxLocale;
  const numLocale = activeLocale === "vi" ? "vi-VN" : "en-US";
  const anyDisabledProvider =
    !providers.stripe.enabled ||
    !providers.momo.enabled ||
    !providers.bank.enabled;

  const firstEnabledProvider =
    METHODS.find((m) =>
      m.provider === "STRIPE"
        ? providers.stripe.enabled
        : m.provider === "MOMO"
          ? providers.momo.enabled
          : providers.bank.enabled,
    )?.provider ?? null;

  return (
    <section
      aria-label={tr("Available plans", "Các gói dịch vụ")}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {tr("Plans", "Các gói dịch vụ")}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            {tr(
              "Flat workspace pricing with no per-seat charges. Yearly billing includes two months free.",
              "Giá trọn gói theo không gian làm việc, không tính phí theo từng người dùng. Thanh toán năm tặng 2 tháng.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label={tr("Display currency", "Đơn vị tiền hiển thị")}
            value={currency}
            onValueChange={(next) => {
              if (next === "USD" || next === "VND") {
                onCurrencyChange(next);
              }
            }}
            className="billing-segmented"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="USD">USD</SegmentedControlItem>
            <SegmentedControlItem value="VND">VND</SegmentedControlItem>
          </SegmentedControl>

          <SegmentedControl
            aria-label={tr("Billing interval", "Chu kỳ thanh toán")}
            value={interval}
            onValueChange={(next) => {
              if (next === "MONTHLY" || next === "YEARLY") {
                onIntervalChange(next);
              }
            }}
            className="billing-segmented"
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="MONTHLY">
              {tr("Monthly", "Theo tháng")}
            </SegmentedControlItem>
            <SegmentedControlItem value="YEARLY">
              {tr("Yearly", "Theo năm")}
              <span className="text-[11px] font-semibold text-[var(--accent-text)]">
                {tr("Save 17%", "Tiết kiệm 17%")}
              </span>
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      {!canManage ? (
        <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]">
          {tr(
            "Only owners and admins can change the workspace plan.",
            "Chỉ chủ sở hữu và quản trị viên mới có thể thay đổi gói dịch vụ.",
          )}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const copy = getLocalizedPlanCopy(plan, activeLocale);
          const isCurrent = plan.id === currentPlan;
          const isFree = plan.id === "FREE";
          const direction: "upgrade" | "same" | "switch" =
            PLAN_RANK[plan.id] > PLAN_RANK[currentPlan]
              ? "upgrade"
              : PLAN_RANK[plan.id] === PLAN_RANK[currentPlan]
                ? "same"
                : "switch";
          const headlineAmount = plan.prices[currency][interval];
          const monthlyEquivalent =
            interval === "YEARLY" && headlineAmount > 0
              ? Math.round(headlineAmount / 12)
              : null;
          const isPrimaryCard =
            direction === "upgrade" &&
            (plan.recommended || currentPlan === "PRO");

          return (
            <article
              key={plan.id}
              className={`crm-surface-card flex flex-col rounded-xl border bg-[var(--surface-card)] p-5 ${
                isCurrent
                  ? "border-[var(--accent)]"
                  : plan.recommended
                    ? "border-[var(--border-strong)]"
                    : "border-[var(--border-card)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {plan.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                    {copy.summary}
                  </p>
                </div>
                {isCurrent ? (
                  <span className="shrink-0 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-text)]">
                    {tr("Current", "Hiện tại")}
                  </span>
                ) : plan.recommended ? (
                  <span className="shrink-0 rounded bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                    {tr("Recommended", "Khuyên dùng")}
                  </span>
                ) : null}
              </div>

              <div className="mt-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {isFree
                      ? formatBillingAmount(0, currency, activeLocale)
                      : formatBillingAmount(
                          headlineAmount,
                          currency,
                          activeLocale,
                        )}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {isFree
                      ? tr("forever", "mãi mãi")
                      : interval === "MONTHLY"
                        ? tr("/ workspace / mo", "/ tổ chức / tháng")
                        : tr("/ workspace / yr", "/ tổ chức / năm")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                  {monthlyEquivalent !== null
                    ? tr(
                        `${formatBillingAmount(monthlyEquivalent, currency, activeLocale)} / mo billed yearly`,
                        `${formatBillingAmount(monthlyEquivalent, currency, activeLocale)} / tháng khi trả theo năm`,
                      )
                    : formatLimitLine(plan, numLocale, tr)}
                </p>
                {monthlyEquivalent !== null ? (
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {formatLimitLine(plan, numLocale, tr)}
                  </p>
                ) : null}
              </div>

              <ul className="mt-4 flex-1 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                {copy.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm text-[var(--text-secondary)]"
                  >
                    <CheckIcon
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
                {isFree ? (
                  <p className="py-1.5 text-xs text-[var(--text-muted)]">
                    {isCurrent
                      ? tr(
                          "Active on this workspace.",
                          "Đang áp dụng cho không gian làm việc này.",
                        )
                      : tr(
                          "Included automatically if a paid plan ends.",
                          "Tự động áp dụng khi gói trả phí kết thúc.",
                        )}
                  </p>
                ) : (
                  METHODS.map((method) => {
                    const provider =
                      method.provider === "STRIPE"
                        ? providers.stripe
                        : method.provider === "MOMO"
                          ? providers.momo
                          : providers.bank;
                    const useCardPortal =
                      method.provider === "STRIPE" && hasActiveCardSubscription;
                    const price = plan.prices[provider.currency][interval];
                    const disabled =
                      !canManage || !provider.enabled || busy !== null;
                    const busyKey = useCardPortal
                      ? "portal"
                      : `${plan.id}:${method.provider}`;
                    const Icon = method.icon;
                    const isPrimaryAction =
                      isPrimaryCard && method.provider === firstEnabledProvider;
                    const label = getMethodLabel(
                      method.provider,
                      direction,
                      hasActiveCardSubscription,
                      tr,
                    );

                    return (
                      <Button
                        key={method.provider}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (useCardPortal) {
                            onOpenPortal();
                          } else {
                            onCheckout(plan.id, method.provider);
                          }
                        }}
                        className={`flex h-9 w-full items-center justify-between rounded-md px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
                          isPrimaryAction
                            ? "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
                            : "border border-[var(--border-control)] bg-[var(--surface-control-on-card)] text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon
                            className={`h-4 w-4 ${
                              isPrimaryAction
                                ? "opacity-90"
                                : "text-[var(--text-muted)]"
                            }`}
                            aria-hidden="true"
                          />
                          {busy === busyKey
                            ? useCardPortal
                              ? tr("Opening…", "Đang mở…")
                              : tr("Starting…", "Đang khởi tạo…")
                            : label}
                        </span>
                        {!useCardPortal ? (
                          <span
                            className={`tabular-nums text-xs ${
                              isPrimaryAction
                                ? "opacity-90"
                                : "text-[var(--text-muted)]"
                            }`}
                          >
                            {formatBillingAmount(
                              price,
                              provider.currency,
                              activeLocale,
                            )}
                            {interval === "MONTHLY"
                              ? tr(" / mo", " / tháng")
                              : tr(" / yr", " / năm")}
                          </span>
                        ) : null}
                      </Button>
                    );
                  })
                )}
              </div>
            </article>
          );
        })}
      </div>

      {anyDisabledProvider ? (
        <p className="text-xs text-[var(--text-muted)]">
          {tr(
            "Disabled payment methods are not available right now.",
            "Một số phương thức thanh toán tạm tắt vì chưa được cấu hình.",
          )}
        </p>
      ) : null}
    </section>
  );
}

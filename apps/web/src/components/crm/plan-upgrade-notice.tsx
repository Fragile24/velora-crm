"use client";

import { LockIcon } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";

interface PlanUpgradeNoticeProps {
  title: string;
  description: string;
  requiredPlanName: "Growth" | "Scale";
  compact?: boolean;
}

export function PlanUpgradeNotice({
  title,
  description,
  requiredPlanName,
  compact = false,
}: PlanUpgradeNoticeProps) {
  const { can } = useTenant();
  const { locale } = useI18n();
  const isVi = locale === "vi";
  const canReadBilling = can("billing:read");

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-4 py-3 text-sm">
        <div className="flex items-start gap-2.5">
          <LockIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium text-[var(--text-primary)]">{title}</p>
            <p className="text-xs text-[var(--text-muted)]">{description}</p>
          </div>
        </div>
        {canReadBilling ? (
          <Link
            href="/organization?tab=billing"
            className="inline-flex h-8 shrink-0 items-center rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
          >
            {isVi
              ? `Xem gói ${requiredPlanName}`
              : `View ${requiredPlanName} plan`}
          </Link>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">
            {isVi
              ? `Hãy liên hệ quản trị viên tổ chức để nâng cấp lên gói ${requiredPlanName}.`
              : `Ask a workspace admin to upgrade to ${requiredPlanName}.`}
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label={title}
      className="mx-auto flex w-full max-w-lg flex-col items-start gap-3 rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6"
    >
      <div className="flex items-center gap-2 text-[var(--text-muted)]">
        <LockIcon className="h-4 w-4" aria-hidden="true" />
        <span className="text-xs font-medium">
          {isVi ? `Gói ${requiredPlanName}` : `${requiredPlanName} plan`}
        </span>
      </div>
      <div>
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{description}</p>
      </div>
      {canReadBilling ? (
        <Link
          href="/organization?tab=billing"
          className="mt-1 inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
        >
          {isVi ? "So sánh các gói" : "Compare plans"}
        </Link>
      ) : (
        <p className="text-xs text-[var(--text-muted)]">
          {isVi
            ? `Hãy liên hệ chủ sở hữu hoặc quản trị viên để nâng cấp không gian làm việc lên gói ${requiredPlanName}.`
            : `Ask an owner or admin to upgrade this workspace to ${requiredPlanName}.`}
        </p>
      )}
    </section>
  );
}

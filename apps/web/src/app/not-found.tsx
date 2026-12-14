"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/crm/brand-mark";
import { useI18n } from "@/lib/i18n/i18n-context";

export default function NotFoundPage() {
  const { tr } = useI18n();

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-1 flex-col items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--text-primary)]">
      <div className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <BrandMark className="h-7 w-7" />
          <span>Velora CRM</span>
        </div>

        <p className="mt-5 font-mono text-xs text-[var(--text-muted)]">404</p>
        <h1 className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
          {tr("Page not found", "Không tìm thấy trang")}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-[var(--text-muted)]">
          {tr(
            "The page you requested does not exist or may have moved.",
            "Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển.",
          )}
        </p>

        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
            <span>{tr("Back to workspace", "Quay lại không gian làm việc")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

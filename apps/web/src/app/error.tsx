"use client";

import { AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { BrandMark } from "@/components/crm/brand-mark";
import { useI18n } from "@/lib/i18n/i18n-context";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { tr } = useI18n();

  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--surface-canvas)] px-4 py-12 text-[var(--text-primary)]">
      <div className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <BrandMark className="h-7 w-7" />
          <span>Velora CRM</span>
        </div>

        <div className="mt-5 flex items-start gap-3">
          <AlertCircleIcon
            className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h1 className="text-base font-semibold text-[var(--text-primary)]">
              {tr("Something went wrong", "Đã xảy ra lỗi ngoài dự kiến")}
            </h1>
            <p className="text-sm leading-6 text-[var(--text-muted)]">
              {tr(
                "This screen ran into an unexpected error. Try reloading it or return to your workspace.",
                "Màn hình này gặp sự cố khi hiển thị. Bạn có thể thử tải lại hoặc quay lại không gian làm việc.",
              )}
            </p>
            {error.digest ? (
              <p className="font-mono text-xs text-[var(--text-placeholder)]">
                {tr("Reference: ", "Mã tham chiếu: ")}
                {error.digest}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
            <span>{tr("Try again", "Thử lại")}</span>
          </button>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] px-3.5 text-sm font-medium text-[var(--text-primary)] no-underline hover:bg-[var(--surface-control-hover)]"
          >
            {tr("Back to workspace", "Quay lại không gian làm việc")}
          </Link>
        </div>
      </div>
    </div>
  );
}

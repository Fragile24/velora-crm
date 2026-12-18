"use client";

import { ArrowLeftIcon, CalendarIcon, LogInIcon, LogOutIcon, WrenchIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicSiteReleaseStatus } from "@/features/platform-admin/platform-admin.types";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { BrandMark } from "./brand-mark";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggleButton } from "./theme-toggle";

const FALLBACK_STATUS: PublicSiteReleaseStatus = {
  isReleased: false,
  titleEn: "Velora CRM is coming soon",
  titleVi: "Velora CRM sắp ra mắt",
  messageEn:
    "We are putting the final touches on the workspace. Check back soon.",
  messageVi:
    "Chúng tôi đang hoàn thiện những bước cuối cùng cho không gian làm việc. Hẹn sớm gặp lại bạn.",
  launchDate: null,
  updatedAt: null,
};

interface ComingSoonViewProps {
  status?: PublicSiteReleaseStatus | null;
  previewMode?: boolean;
}

export function ComingSoonView({
  status,
  previewMode = false,
}: ComingSoonViewProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const { authStatus, sessionUser, signOut } = useTenant();
  const isVi = locale === "vi";
  const resolved = status ?? FALLBACK_STATUS;
  const isPlatformAdmin = Boolean(sessionUser?.isPlatformAdmin);

  const formattedDate = resolved.launchDate
    ? (() => {
        const parsed = new Date(resolved.launchDate);
        if (Number.isNaN(parsed.getTime())) return null;
        return new Intl.DateTimeFormat(isVi ? "vi-VN" : "en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          timeZone: "UTC",
        }).format(parsed);
      })()
    : null;

  const handleSignOut = async () => {
    await signOut();
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <BrandMark className="h-7 w-7" />
          <span>Velora CRM</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggleButton />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="crm-surface-card w-full max-w-lg rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-7 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {isVi ? resolved.titleVi : resolved.titleEn}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
            {isVi ? resolved.messageVi : resolved.messageEn}
          </p>

          {formattedDate ? (
            <div className="mt-5 inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
              <CalendarIcon className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>
                {isVi ? "Dự kiến ra mắt:" : "Expected launch:"}{" "}
                <strong className="font-medium text-[var(--text-primary)]">
                  {formattedDate}
                </strong>
              </span>
            </div>
          ) : null}

          {authStatus === "authenticated" && !isPlatformAdmin ? (
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <p className="text-xs text-[var(--text-muted)]">
                {isVi
                  ? `Đang đăng nhập với ${sessionUser?.email ?? ""}. Trang sẽ mở truy cập ngay khi phát hành.`
                  : `Signed in as ${sessionUser?.email ?? ""}. Access opens as soon as launch goes live.`}
              </p>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
              >
                <LogOutIcon className="h-4 w-4" aria-hidden="true" />
                <span>{isVi ? "Đăng xuất" : "Sign out"}</span>
              </button>
            </div>
          ) : isPlatformAdmin ? (
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-5">
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
              >
                <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {previewMode
                    ? isVi
                      ? "Quay lại thử nghiệm"
                      : "Back to testing"
                    : isVi
                      ? "Vào không gian làm việc"
                      : "Open workspace"}
                </span>
              </Link>
              <Link
                href="/platform-admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-secondary)] no-underline hover:bg-[var(--surface-control-hover)]"
              >
                <WrenchIcon className="h-4 w-4" aria-hidden="true" />
                <span>{isVi ? "Công tắc phát hành" : "Launch controls"}</span>
              </Link>
            </div>
          ) : (
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <Link
                href="/signin"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] no-underline hover:text-[var(--text-primary)]"
              >
                <LogInIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isVi ? "Đăng nhập quản trị viên" : "Admin sign in"}</span>
              </Link>
            </div>
          )}
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-4 px-5 py-4 text-xs text-[var(--text-muted)]">
        <Link href="/legal/terms" className="hover:text-[var(--text-primary)]">
          {isVi ? "Điều khoản dịch vụ" : "Terms of service"}
        </Link>
        <Link href="/legal/privacy" className="hover:text-[var(--text-primary)]">
          {isVi ? "Chính sách bảo mật" : "Privacy policy"}
        </Link>
        <Link
          href="/legal/billing-policy"
          className="hover:text-[var(--text-primary)]"
        >
          {isVi ? "Chính sách thanh toán" : "Billing policy"}
        </Link>
      </footer>
    </div>
  );
}

"use client";

import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/crm/brand-mark";
import { LanguageSwitcher } from "@/components/crm/language-switcher";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { LEGAL_CONFIG, LEGAL_NAV_ITEMS } from "../legal-config";
import { getLegalDocument, type LegalDocKey } from "../legal-content";

export function LegalPageShell({ docKey }: { docKey: LegalDocKey }) {
  const pathname = usePathname();
  const { locale } = useI18n();
  const { authStatus } = useTenant();
  const isVi = locale === "vi";
  const doc = getLegalDocument(docKey, locale);
  const backHref = authStatus === "authenticated" ? "/" : "/signin";
  const backLabel =
    authStatus === "authenticated"
      ? isVi
        ? "Quay lại không gian làm việc"
        : "Back to workspace"
      : isVi
        ? "Quay lại đăng nhập"
        : "Back to sign in";

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="crm-topbar sticky top-0 z-20 flex h-14 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] no-underline"
          >
            <BrandMark className="h-7 w-7" />
            <span>{LEGAL_CONFIG.brandName}</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-secondary)] no-underline hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label={isVi ? "Tài liệu pháp lý" : "Legal documents"}
          className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-4"
        >
          {LEGAL_NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-8 items-center rounded-md px-3 text-xs font-medium no-underline transition-colors ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                {isVi ? item.labelVi : item.labelEn}
              </Link>
            );
          })}
        </nav>

        <article className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6 sm:p-8">
          <header className="border-b border-[var(--border-subtle)] pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {doc.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
              {doc.subtitle}
            </p>
            <p className="mt-3 font-mono text-xs text-[var(--text-muted)]">
              {isVi ? "Ngày hiệu lực: " : "Effective date: "}
              {LEGAL_CONFIG.effectiveDate}
            </p>
          </header>

          <div className="mt-6 space-y-7">
            {doc.sections.map((section) => (
              <section key={section.id} className="space-y-2.5">
                <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                  {section.heading}
                </h2>
                {section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-6 text-[var(--text-secondary)]"
                  >
                    {paragraph}
                  </p>
                ))}
                {section.bullets ? (
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-[var(--text-secondary)]">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </article>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-sidebar)] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 text-xs leading-5 text-[var(--text-muted)] sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="font-medium text-[var(--text-secondary)]">
              {LEGAL_CONFIG.entityName}
            </p>
            <p>
              {isVi ? "MST / Mã số DN: " : "Tax / Enterprise Code: "}
              <span className="font-mono">{LEGAL_CONFIG.taxCode}</span> ·{" "}
              {isVi ? "Đại diện pháp luật: " : "Legal representative: "}
              {LEGAL_CONFIG.legalRepresentative}
            </p>
            <p>
              {LEGAL_CONFIG.address} · {LEGAL_CONFIG.phone} ·{" "}
              <a
                href={`mailto:${LEGAL_CONFIG.legalEmail}`}
                className="text-[var(--accent-text)] hover:underline"
              >
                {LEGAL_CONFIG.legalEmail}
              </a>
            </p>
          </div>

          {LEGAL_CONFIG.moitUrl ? (
            <a
              href={LEGAL_CONFIG.moitUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 py-1.5 font-medium text-[var(--text-primary)] no-underline hover:bg-[var(--surface-control-hover)]"
            >
              <span>
                {isVi
                  ? "Đã thông báo Bộ Công Thương"
                  : "Notified with MOIT (online.gov.vn)"}
              </span>
              <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </footer>
    </div>
  );
}

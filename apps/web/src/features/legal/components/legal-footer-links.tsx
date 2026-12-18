"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/i18n-context";
import { LEGAL_CONFIG, LEGAL_NAV_ITEMS } from "../legal-config";

export function LegalFooterLinks({
  showEntityLine = false,
  className = "",
}: {
  showEntityLine?: boolean;
  className?: string;
}) {
  const { locale } = useI18n();
  const isVi = locale === "vi";

  return (
    <div className={`space-y-2 text-xs text-[var(--text-muted)] ${className}`}>
      <nav
        aria-label={isVi ? "Liên kết pháp lý" : "Legal links"}
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
      >
        {LEGAL_NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-[var(--text-muted)] no-underline hover:text-[var(--text-primary)] hover:underline"
          >
            {isVi ? item.labelVi : item.labelEn}
          </Link>
        ))}
        <Link
          href="/support"
          className="text-[var(--text-muted)] no-underline hover:text-[var(--text-primary)] hover:underline"
        >
          {isVi ? "Liên hệ hỗ trợ" : "Contact support"}
        </Link>
      </nav>

      {showEntityLine ? (
        <p className="leading-5 text-[var(--text-muted)]">
          {LEGAL_CONFIG.entityName} ·{" "}
          {isVi ? "MST: " : "Tax ID: "}
          <span className="font-mono">{LEGAL_CONFIG.taxCode}</span> ·{" "}
          {LEGAL_CONFIG.legalEmail}
        </p>
      ) : null}
    </div>
  );
}

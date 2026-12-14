"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { getAccount } from "../accounts.api";
import type { AccountRecord } from "../accounts.types";
import { AccountForm } from "./account-form";

export function EditAccountClient({ accountId }: { accountId: string }) {
  const { tenantSlug } = useTenant();
  const { tr } = useI18n();
  const [account, setAccount] = useState<AccountRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAccount(accountId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error && err.message ? err.message : "__not_found__",
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          {tr("Loading account…", "Đang tải thông tin công ty…")}
        </p>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error && error !== "__not_found__"
            ? error
            : tr("Account not found", "Không tìm thấy công ty")}
        </p>
        <Link
          href="/accounts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Accounts", "← Quay lại danh sách công ty")}
        </Link>
      </div>
    );
  }

  return <AccountForm mode="edit" initialAccount={account} />;
}

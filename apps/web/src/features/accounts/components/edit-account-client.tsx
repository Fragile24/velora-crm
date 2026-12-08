"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-context";
import { getAccount } from "../accounts.api";
import type { AccountRecord } from "../accounts.types";
import { AccountForm } from "./account-form";

export function EditAccountClient({ accountId }: { accountId: string }) {
  const { tenantSlug } = useTenant();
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
        setError(err instanceof Error ? err.message : "Account not found");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading account…</p>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Account not found"}
        </p>
        <Link
          href="/accounts"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Accounts
        </Link>
      </div>
    );
  }

  return <AccountForm mode="edit" initialAccount={account} />;
}

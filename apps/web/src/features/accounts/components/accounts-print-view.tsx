"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useTenant } from "@/lib/tenant-context";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
} from "../accounts.constants";
import type {
  AccountRecord,
  PaginatedAccountsResponse,
} from "../accounts.types";

export function AccountsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const idsParam = searchParams.get("ids") ?? "";
  const queryString = searchParams.toString();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(queryString);
    params.delete("ids");
    params.set("page", "1");
    params.set("pageSize", "100");

    apiFetch<PaginatedAccountsResponse>(
      `/api/accounts?${params.toString()}`,
      {
        tenantSlug,
        signal: controller.signal,
      },
    )
      .then((response) => {
        const selectedSet = new Set(
          idsParam
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean),
        );
        const filtered =
          selectedSet.size > 0
            ? response.items.filter((account) => selectedSet.has(account.id))
            : response.items;
        setAccounts(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load printable accounts",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/accounts" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to Accounts</span>
        </Button>

        <Button
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
        >
          <PrinterIcon className="h-4 w-4" aria-hidden="true" />
          <span>Print / Save as PDF</span>
        </Button>
      </div>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Velora CRM — Accounts Print View
          </h1>
          <p className="text-xs text-slate-600">
            Workspace: {activeTenant?.name ?? tenantSlug} · {accounts.length}{" "}
            {accounts.length === 1 ? "account" : "accounts"}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          Generated {new Date().toLocaleString()}
        </p>
      </header>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading accounts for print…</p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">Account Name</th>
              <th className="p-2 font-semibold">Type</th>
              <th className="p-2 font-semibold">Industry</th>
              <th className="p-2 font-semibold">Website</th>
              <th className="p-2 font-semibold">Phone</th>
              <th className="p-2 text-right font-semibold">Employees</th>
              <th className="p-2 text-right font-semibold">Annual Revenue</th>
              <th className="p-2 text-right font-semibold">Contacts</th>
              <th className="p-2 text-right font-semibold">Deals</th>
              <th className="p-2 font-semibold">Location</th>
              <th className="p-2 font-semibold">Owner</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {account.name}
                </td>
                <td className="p-2">{getAccountTypeLabel(account.type)}</td>
                <td className="p-2">{account.industry ?? "—"}</td>
                <td className="p-2">{account.website ?? "—"}</td>
                <td className="p-2">{account.phone ?? "—"}</td>
                <td className="p-2 text-right font-mono">
                  {account.noOfEmployees !== null
                    ? account.noOfEmployees.toLocaleString()
                    : "—"}
                </td>
                <td className="p-2 text-right font-mono">
                  {formatAccountRevenue(account.annualRevenue)}
                </td>
                <td className="p-2 text-right">{account.contactCount}</td>
                <td className="p-2 text-right">{account.dealCount}</td>
                <td className="p-2">
                  {[account.city, account.state, account.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">{account.owner?.name ?? "Unassigned"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
import { apiFetch } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  formatAccountRevenue,
  getAccountTypeLabel,
  getIndustryLabel,
} from "../accounts.constants";
import type {
  AccountRecord,
  PaginatedAccountsResponse,
} from "../accounts.types";

export function AccountsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const numberLocale = locale === "vi" ? "vi-VN" : "en-US";
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [printedAt] = useState(() => new Date());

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
          err instanceof Error && err.message
            ? err.message
            : "__load_failed__",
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
          <span>{tr("Back to Accounts", "Quay lại danh sách công ty")}</span>
        </Button>

        <Button
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
        >
          <PrinterIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Print / Save as PDF", "In / Lưu thành PDF")}</span>
        </Button>
      </div>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {tr(
              "Velora CRM — Accounts Print View",
              "Velora CRM — Bản in danh sách công ty",
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} ·{" "}
            {tr(
              `${accounts.length} ${
                accounts.length === 1 ? "account" : "accounts"
              }`,
              `${accounts.length} công ty`,
            )}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {tr("Generated", "Tạo lúc")}{" "}
          {isClient ? formatDateTime(printedAt) : "—"}
        </p>
      </header>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error === "__load_failed__"
            ? tr(
                "Unable to load printable accounts",
                "Không thể tải danh sách công ty để in",
              )
            : error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">
          {tr(
            "Loading accounts for print…",
            "Đang tải danh sách công ty để in…",
          )}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">
                {tr("Account Name", "Tên công ty")}
              </th>
              <th className="p-2 font-semibold">{tr("Type", "Loại")}</th>
              <th className="p-2 font-semibold">
                {tr("Industry", "Ngành nghề")}
              </th>
              <th className="p-2 font-semibold">{tr("Website", "Website")}</th>
              <th className="p-2 font-semibold">
                {tr("Phone", "Điện thoại")}
              </th>
              <th className="p-2 text-right font-semibold">
                {tr("Employees", "Nhân viên")}
              </th>
              <th className="p-2 text-right font-semibold">
                {tr("Annual Revenue", "Doanh thu năm")}
              </th>
              <th className="p-2 text-right font-semibold">
                {tr("Contacts", "Liên hệ")}
              </th>
              <th className="p-2 text-right font-semibold">
                {tr("Deals", "Cơ hội")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Location", "Địa điểm")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Owner", "Người phụ trách")}
              </th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {account.name}
                </td>
                <td className="p-2">
                  {getAccountTypeLabel(account.type, locale)}
                </td>
                <td className="p-2">
                  {account.industry
                    ? getIndustryLabel(account.industry, locale)
                    : "—"}
                </td>
                <td className="p-2">{account.website ?? "—"}</td>
                <td className="p-2">{account.phone ?? "—"}</td>
                <td className="p-2 text-right font-mono">
                  {account.noOfEmployees !== null
                    ? account.noOfEmployees.toLocaleString(numberLocale)
                    : "—"}
                </td>
                <td className="p-2 text-right font-mono">
                  {formatAccountRevenue(account.annualRevenue, locale)}
                </td>
                <td className="p-2 text-right">{account.contactCount}</td>
                <td className="p-2 text-right">{account.dealCount}</td>
                <td className="p-2">
                  {[account.city, account.state, account.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">
                  {account.owner?.name ?? tr("Unassigned", "Chưa phân công")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

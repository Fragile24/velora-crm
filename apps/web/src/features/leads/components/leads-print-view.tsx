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
  formatCurrency,
  getRatingLabel,
  getSourceLabel,
  getStatusLabel,
} from "../leads.constants";
import type { LeadRecord, PaginatedLeadsResponse } from "../leads.types";

export function LeadsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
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

    apiFetch<PaginatedLeadsResponse>(`/api/leads?${params.toString()}`, {
      tenantSlug,
      signal: controller.signal,
    })
      .then((res) => {
        const selectedSet = new Set(
          idsParam
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean),
        );
        const filtered =
          selectedSet.size > 0
            ? res.items.filter((lead) => selectedSet.has(lead.id))
            : res.items;
        setLeads(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : tr("Unable to load printable leads", "Không thể tải danh sách để in"),
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug, tr]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/leads" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Back to Leads", "Quay lại danh sách")}</span>
        </Button>

        <Button
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
        >
          <PrinterIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Print / Save as PDF", "In / Lưu PDF")}</span>
        </Button>
      </div>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {tr(
              "Velora CRM — Leads Print View",
              "Velora CRM — Bản in khách hàng tiềm năng",
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} · {leads.length}{" "}
            {tr("lead(s)", "khách hàng tiềm năng")}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {tr("Generated", "Tạo lúc")}{" "}
          {isClient ? formatDateTime(printedAt) : "—"}
        </p>
      </header>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading leads for print…", "Đang tải danh sách để in…")}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">{tr("Lead Name", "Tên")}</th>
              <th className="p-2 font-semibold">{tr("Company", "Công ty")}</th>
              <th className="p-2 font-semibold">{tr("Title", "Chức danh")}</th>
              <th className="p-2 font-semibold">Email</th>
              <th className="p-2 font-semibold">{tr("Phone", "Điện thoại")}</th>
              <th className="p-2 font-semibold">{tr("Status", "Trạng thái")}</th>
              <th className="p-2 font-semibold">{tr("Source", "Nguồn")}</th>
              <th className="p-2 font-semibold">{tr("Rating", "Xếp hạng")}</th>
              <th className="p-2 text-right font-semibold">
                {tr("Annual Revenue", "Doanh thu năm")}
              </th>
              <th className="p-2 font-semibold">{tr("Location", "Địa điểm")}</th>
              <th className="p-2 font-semibold">{tr("Owner", "Người phụ trách")}</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {lead.fullName}
                </td>
                <td className="p-2">{lead.company}</td>
                <td className="p-2">{lead.title ?? "—"}</td>
                <td className="p-2">{lead.email ?? "—"}</td>
                <td className="p-2">{lead.phone ?? lead.mobile ?? "—"}</td>
                <td className="p-2">{getStatusLabel(lead.leadStatus, locale)}</td>
                <td className="p-2">{getSourceLabel(lead.leadSource, locale)}</td>
                <td className="p-2">{getRatingLabel(lead.rating, locale)}</td>
                <td className="p-2 text-right font-mono">
                  {formatCurrency(lead.annualRevenue)}
                </td>
                <td className="p-2">
                  {[lead.city, lead.state, lead.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">{lead.owner?.name ?? tr("Unassigned", "Chưa phân công")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

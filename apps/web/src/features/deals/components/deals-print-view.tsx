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
  formatDealDate,
  formatDealValue,
  getStageLabel,
} from "../deals.constants";
import type { DealRecord, PaginatedDealsResponse } from "../deals.types";

export function DealsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const [deals, setDeals] = useState<DealRecord[]>([]);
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

    apiFetch<PaginatedDealsResponse>(`/api/deals?${params.toString()}`, {
      tenantSlug,
      signal: controller.signal,
    })
      .then((response) => {
        const selectedSet = new Set(
          idsParam
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean),
        );
        const filtered =
          selectedSet.size > 0
            ? response.items.filter((deal) => selectedSet.has(deal.id))
            : response.items;
        setDeals(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "__load_failed__");
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/deals" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Back to Deals", "Quay lại danh sách cơ hội")}</span>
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
              "Velora CRM — Deals Print View",
              "Velora CRM — Chế độ in cơ hội",
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} ·{" "}
            {tr(
              `${deals.length} deal${deals.length === 1 ? "" : "s"}`,
              `${deals.length} cơ hội`,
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
                "Unable to load printable deals",
                "Không thể tải danh sách cơ hội để in",
              )
            : error}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading deals for print…", "Đang tải danh sách cơ hội để in…")}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">
                {tr("Deal Title", "Tên cơ hội")}
              </th>
              <th className="p-2 font-semibold">{tr("Account", "Công ty")}</th>
              <th className="p-2 font-semibold">{tr("Contact", "Liên hệ")}</th>
              <th className="p-2 font-semibold">{tr("Stage", "Giai đoạn")}</th>
              <th className="p-2 text-right font-semibold">
                {tr("Value", "Giá trị")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Expected Close", "Ngày chốt dự kiến")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Owner", "Người phụ trách")}
              </th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr key={deal.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">{deal.title}</td>
                <td className="p-2">{deal.accountName ?? "—"}</td>
                <td className="p-2">{deal.contactName ?? "—"}</td>
                <td className="p-2">{getStageLabel(deal.stage, locale)}</td>
                <td className="p-2 text-right font-mono">
                  {formatDealValue(deal.value, deal.currency, locale)}
                </td>
                <td className="p-2">
                  {formatDealDate(deal.expectedCloseAt, locale)}
                </td>
                <td className="p-2">
                  {deal.owner?.name ?? tr("Unassigned", "Chưa phân công")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

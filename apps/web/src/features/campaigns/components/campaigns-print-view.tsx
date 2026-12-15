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
  formatCampaignDate,
  formatCampaignMoney,
  getCampaignStatusLabel,
  getCampaignTypeLabel,
} from "../campaigns.constants";
import type {
  CampaignRecord,
  PaginatedCampaignsResponse,
} from "../campaigns.types";

export function CampaignsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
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

    apiFetch<PaginatedCampaignsResponse>(
      `/api/campaigns?${params.toString()}`,
      { tenantSlug, signal: controller.signal },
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
            ? response.items.filter((campaign) => selectedSet.has(campaign.id))
            : response.items;
        setCampaigns(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : tr(
                "Unable to load printable campaigns",
                "Không thể tải danh sách chiến dịch để in",
              ),
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug, tr]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/campaigns" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>
            {tr("Back to Campaigns", "Quay lại danh sách chiến dịch")}
          </span>
        </Button>

        <Button
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
        >
          <PrinterIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Print / Save as PDF", "In / Lưu dưới dạng PDF")}</span>
        </Button>
      </div>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {tr(
              "Velora CRM — Campaigns Print View",
              "Velora CRM — Bản in danh sách chiến dịch",
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} · {campaigns.length}{" "}
            {tr(campaigns.length === 1 ? "campaign" : "campaigns", "chiến dịch")}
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
          {tr("Loading campaigns for print…", "Đang tải chiến dịch để in…")}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">
                {tr("Campaign Name", "Tên chiến dịch")}
              </th>
              <th className="p-2 font-semibold">{tr("Type", "Loại")}</th>
              <th className="p-2 font-semibold">
                {tr("Status", "Trạng thái")}
              </th>
              <th className="p-2 font-semibold">{tr("Start", "Bắt đầu")}</th>
              <th className="p-2 font-semibold">{tr("End", "Kết thúc")}</th>
              <th className="p-2 text-right font-semibold">
                {tr("Budget", "Ngân sách")}
              </th>
              <th className="p-2 text-right font-semibold">
                {tr("Expected Revenue", "Doanh thu dự kiến")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Owner", "Người phụ trách")}
              </th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {campaign.name}
                </td>
                <td className="p-2">
                  {getCampaignTypeLabel(campaign.type, locale)}
                </td>
                <td className="p-2">
                  {getCampaignStatusLabel(campaign.status, locale)}
                </td>
                <td className="p-2">
                  {formatCampaignDate(campaign.startDate, locale)}
                </td>
                <td className="p-2">
                  {formatCampaignDate(campaign.endDate, locale)}
                </td>
                <td className="p-2 text-right font-mono">
                  {formatCampaignMoney(campaign.budget, locale)}
                </td>
                <td className="p-2 text-right font-mono">
                  {formatCampaignMoney(campaign.expectedRevenue, locale)}
                </td>
                <td className="p-2">
                  {campaign.owner?.name ?? tr("Unassigned", "Chưa phân công")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

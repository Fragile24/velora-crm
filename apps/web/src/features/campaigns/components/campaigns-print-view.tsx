"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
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
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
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
            : "Unable to load printable campaigns",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/campaigns" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to Campaigns</span>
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
            Velora CRM — Campaigns Print View
          </h1>
          <p className="text-xs text-slate-600">
            Workspace: {activeTenant?.name ?? tenantSlug} · {campaigns.length}{" "}
            {campaigns.length === 1 ? "campaign" : "campaigns"}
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
        <p className="text-sm text-slate-500">Loading campaigns for print…</p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">Campaign Name</th>
              <th className="p-2 font-semibold">Type</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold">Start</th>
              <th className="p-2 font-semibold">End</th>
              <th className="p-2 text-right font-semibold">Budget</th>
              <th className="p-2 text-right font-semibold">
                Expected Revenue
              </th>
              <th className="p-2 font-semibold">Owner</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {campaign.name}
                </td>
                <td className="p-2">{getCampaignTypeLabel(campaign.type)}</td>
                <td className="p-2">
                  {getCampaignStatusLabel(campaign.status)}
                </td>
                <td className="p-2">
                  {formatCampaignDate(campaign.startDate)}
                </td>
                <td className="p-2">{formatCampaignDate(campaign.endDate)}</td>
                <td className="p-2 text-right font-mono">
                  {formatCampaignMoney(campaign.budget)}
                </td>
                <td className="p-2 text-right font-mono">
                  {formatCampaignMoney(campaign.expectedRevenue)}
                </td>
                <td className="p-2">{campaign.owner?.name ?? "Unassigned"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

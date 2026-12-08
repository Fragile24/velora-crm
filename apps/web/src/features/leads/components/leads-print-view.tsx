"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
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
  const [leads, setLeads] = useState<LeadRecord[]>([]);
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
          err instanceof Error ? err.message : "Unable to load printable leads",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/leads" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to Leads</span>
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
            Velora CRM — Leads Print View
          </h1>
          <p className="text-xs text-slate-600">
            Workspace: {activeTenant?.name ?? tenantSlug} · {leads.length}{" "}
            lead(s)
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
        <p className="text-sm text-slate-500">Loading leads for print…</p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">Lead Name</th>
              <th className="p-2 font-semibold">Company</th>
              <th className="p-2 font-semibold">Title</th>
              <th className="p-2 font-semibold">Email</th>
              <th className="p-2 font-semibold">Phone</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold">Source</th>
              <th className="p-2 font-semibold">Rating</th>
              <th className="p-2 text-right font-semibold">Annual Revenue</th>
              <th className="p-2 font-semibold">Location</th>
              <th className="p-2 font-semibold">Owner</th>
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
                <td className="p-2">{getStatusLabel(lead.leadStatus)}</td>
                <td className="p-2">{getSourceLabel(lead.leadSource)}</td>
                <td className="p-2">{getRatingLabel(lead.rating)}</td>
                <td className="p-2 text-right font-mono">
                  {formatCurrency(lead.annualRevenue)}
                </td>
                <td className="p-2">
                  {[lead.city, lead.state, lead.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">{lead.owner?.name ?? "Unassigned"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

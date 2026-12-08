"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useTenant } from "@/lib/tenant-context";
import { getStatusLabel } from "../contacts.constants";
import type {
  ContactRecord,
  PaginatedContactsResponse,
} from "../contacts.types";

export function ContactsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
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

    apiFetch<PaginatedContactsResponse>(`/api/contacts?${params.toString()}`, {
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
            ? response.items.filter((contact) => selectedSet.has(contact.id))
            : response.items;
        setContacts(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load printable contacts",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href="/contacts" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to Contacts</span>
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
            Velora CRM — Contacts Print View
          </h1>
          <p className="text-xs text-slate-600">
            Workspace: {activeTenant?.name ?? tenantSlug} · {contacts.length}{" "}
            contact(s)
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
        <p className="text-sm text-slate-500">Loading contacts for print…</p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">Contact Name</th>
              <th className="p-2 font-semibold">Account</th>
              <th className="p-2 font-semibold">Title</th>
              <th className="p-2 font-semibold">Department</th>
              <th className="p-2 font-semibold">Email</th>
              <th className="p-2 font-semibold">Phone</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold">Location</th>
              <th className="p-2 font-semibold">Owner</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((contact) => (
              <tr key={contact.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {contact.fullName}
                </td>
                <td className="p-2">{contact.accountName ?? "—"}</td>
                <td className="p-2">{contact.title ?? "—"}</td>
                <td className="p-2">{contact.department ?? "—"}</td>
                <td className="p-2">{contact.email ?? "—"}</td>
                <td className="p-2">{contact.phone ?? contact.mobile ?? "—"}</td>
                <td className="p-2">{getStatusLabel(contact.status)}</td>
                <td className="p-2">
                  {[contact.city, contact.state, contact.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">{contact.owner?.name ?? "Unassigned"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

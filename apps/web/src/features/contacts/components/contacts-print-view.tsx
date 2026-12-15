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
import { getDepartmentLabel, getStatusLabel } from "../contacts.constants";
import type {
  ContactRecord,
  PaginatedContactsResponse,
} from "../contacts.types";

export function ContactsPrintView() {
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDateTime } = useI18n();
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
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
            : tr(
                "Unable to load printable contacts",
                "Không thể tải danh sách liên hệ để in",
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
          render={<Link href="/contacts" />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>{tr("Back to Contacts", "Quay lại danh sách liên hệ")}</span>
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
              "Velora CRM — Contacts Print View",
              "Velora CRM — Bản in danh sách liên hệ",
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} ·{" "}
            {tr(`${contacts.length} contact(s)`, `${contacts.length} liên hệ`)}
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
          {tr(
            "Loading contacts for print…",
            "Đang tải danh sách liên hệ để in…",
          )}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">
                {tr("Contact Name", "Tên liên hệ")}
              </th>
              <th className="p-2 font-semibold">{tr("Account", "Công ty")}</th>
              <th className="p-2 font-semibold">{tr("Title", "Chức danh")}</th>
              <th className="p-2 font-semibold">
                {tr("Department", "Phòng ban")}
              </th>
              <th className="p-2 font-semibold">{tr("Email", "Email")}</th>
              <th className="p-2 font-semibold">{tr("Phone", "Điện thoại")}</th>
              <th className="p-2 font-semibold">
                {tr("Status", "Trạng thái")}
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
            {contacts.map((contact) => (
              <tr key={contact.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {contact.fullName}
                </td>
                <td className="p-2">{contact.accountName ?? "—"}</td>
                <td className="p-2">{contact.title ?? "—"}</td>
                <td className="p-2">
                  {contact.department
                    ? getDepartmentLabel(contact.department, locale)
                    : "—"}
                </td>
                <td className="p-2">{contact.email ?? "—"}</td>
                <td className="p-2">{contact.phone ?? contact.mobile ?? "—"}</td>
                <td className="p-2">{getStatusLabel(contact.status, locale)}</td>
                <td className="p-2">
                  {[contact.city, contact.state, contact.country]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="p-2">
                  {contact.owner?.name ?? tr("Unassigned", "Chưa phân công")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

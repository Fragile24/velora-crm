"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { CheckIcon, ChevronDownIcon, HistoryIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { PlanUpgradeNotice } from "@/components/crm/plan-upgrade-notice";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { fetchOrganizationAuditLogs } from "../organization.api";
import type { AuditLogEntry } from "../organization.types";

const ACTION_FILTERS = [
  { value: "ALL", label: "All events" },
  { value: "ORG_SETTINGS_UPDATED", label: "Settings updated" },
  { value: "INVITATION_CREATED", label: "Invitation sent" },
  { value: "INVITATION_RESENT", label: "Invitation resent" },
  { value: "INVITATION_REVOKED", label: "Invitation revoked" },
  { value: "INVITATION_ACCEPTED", label: "Invitation accepted" },
  { value: "MEMBER_ROLE_UPDATED", label: "Member role changed" },
  { value: "MEMBER_STATUS_UPDATED", label: "Member status changed" },
  { value: "MEMBER_PROFILE_UPDATED", label: "Member profile updated" },
  { value: "MEMBER_REMOVED", label: "Member removed" },
  { value: "OWNERSHIP_TRANSFERRED", label: "Ownership transferred" },
  { value: "ROLE_CREATED", label: "Role created" },
  { value: "ROLE_UPDATED", label: "Role updated" },
  { value: "ROLE_DELETED", label: "Role deleted" },
  { value: "BILLING_PAYMENT_TRANSFERRED", label: "Transfer reported" },
  { value: "BILLING_PAYMENT_CONFIRMED", label: "Payment confirmed" },
  { value: "BILLING_PAYMENT_REJECTED", label: "Payment rejected" },
  { value: "BILLING_PLAN_CHANGED", label: "Plan changed" },
  {
    value: "BILLING_SUBSCRIPTION_CANCELED",
    label: "Plan cancellation scheduled",
  },
  {
    value: "BILLING_SUBSCRIPTION_RESUMED",
    label: "Plan renewal resumed",
  },
];

const ACTION_LABELS: Record<string, string> = Object.fromEntries(
  ACTION_FILTERS.filter((f) => f.value !== "ALL").map((f) => [
    f.value,
    f.label,
  ]),
);

export function AuditLogPanel() {
  const { tenantSlug, can, hasFeature } = useTenant();
  const { t, formatDateTime } = useI18n();
  const canView = can("audit:read");
  const auditEnabled = hasFeature("auditLogs");

  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canView || !auditEnabled) return;
    let active = true;
    fetchOrganizationAuditLogs(tenantSlug, {
      action: actionFilter,
      limit: 100,
    })
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.total);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load audit logs",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actionFilter, auditEnabled, canView, tenantSlug]);

  if (!auditEnabled) {
    return (
      <PlanUpgradeNotice
        title="Organization audit log"
        description="Track role changes, member updates, invitations, and billing events across your workspace on the Scale plan."
        requiredPlanName="Scale"
      />
    );
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t("common.noPermission")}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <HistoryIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
            {t("org.audit.title")}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {t("org.audit.subtitle")} ({total} total)
          </p>
        </div>

        <div className="w-56">
          <Select
            items={ACTION_FILTERS}
            value={actionFilter}
            onValueChange={(next) => {
              if (typeof next === "string" && next) setActionFilter(next);
            }}
          >
            <SelectTrigger
              aria-label="Filter audit events by action"
              className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              <SelectValue />
              <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
              {ACTION_FILTERS.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                  className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                >
                  {item.label}
                  <SelectItemIndicator>
                    <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-2.5">Timestamp</th>
              <th className="px-4 py-2.5">Event</th>
              <th className="px-4 py-2.5">Actor</th>
              <th className="px-4 py-2.5">Target</th>
              <th className="px-4 py-2.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  {t("common.loading")}
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  {t("org.audit.empty")}
                </td>
              </tr>
            ) : (
              items.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                    {formatDateTime(entry.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                      {ACTION_LABELS[entry.action] ?? entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {entry.actor ? (
                      <div>
                        <div className="font-medium text-slate-900">
                          {entry.actor.name}
                        </div>
                        <div className="text-slate-500">
                          {entry.actor.email}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">System</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <span className="font-medium text-slate-900">
                      {entry.targetLabel ?? entry.targetType}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {entry.metadata
                      ? Object.entries(entry.metadata)
                          .map(([k, v]) =>
                            `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`,
                          )
                          .join(" · ")
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

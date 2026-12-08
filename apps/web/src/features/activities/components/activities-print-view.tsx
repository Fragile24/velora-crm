"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useTenant } from "@/lib/tenant-context";
import {
  ACTIVITY_MODULE_CONFIG,
  formatActivityDate,
  formatActivityDateTime,
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
} from "../activities.constants";
import type {
  ActivityModuleType,
  ActivityRecord,
  PaginatedActivitiesResponse,
} from "../activities.types";

export function ActivitiesPrintView({
  moduleType,
}: {
  moduleType: ActivityModuleType;
}) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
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

    apiFetch<PaginatedActivitiesResponse>(
      `/api${config.basePath}?${params.toString()}`,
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
            ? response.items.filter((activity) => selectedSet.has(activity.id))
            : response.items;
        setActivities(filtered);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Unable to load printable data",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [config.basePath, idsParam, queryString, tenantSlug]);

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href={config.basePath} />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>Back to {config.plural}</span>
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
            Velora CRM — {config.plural} Print View
          </h1>
          <p className="text-xs text-slate-600">
            Workspace: {activeTenant?.name ?? tenantSlug} · {activities.length}{" "}
            {activities.length === 1
              ? config.singular.toLowerCase()
              : config.plural.toLowerCase()}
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
        <p className="text-sm text-slate-500">Loading printable data…</p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">{config.subjectLabel}</th>
              <th className="p-2 font-semibold">Account</th>
              <th className="p-2 font-semibold">Contact</th>
              <th className="p-2 font-semibold">Deal</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold">Priority</th>
              {moduleType === "TASK" ? (
                <th className="p-2 font-semibold">Due Date</th>
              ) : null}
              {moduleType === "MEETING" ? (
                <>
                  <th className="p-2 font-semibold">Start</th>
                  <th className="p-2 font-semibold">End</th>
                  <th className="p-2 font-semibold">Location</th>
                </>
              ) : null}
              {moduleType === "CALL" ? (
                <>
                  <th className="p-2 font-semibold">Call Start</th>
                  <th className="p-2 text-right font-semibold">Duration</th>
                  <th className="p-2 font-semibold">Direction</th>
                  <th className="p-2 font-semibold">Result</th>
                </>
              ) : null}
              <th className="p-2 font-semibold">Assigned To</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => (
              <tr key={activity.id} className="border-b border-slate-200">
                <td className="p-2 font-medium text-slate-900">
                  {activity.subject}
                </td>
                <td className="p-2">{activity.accountName ?? "—"}</td>
                <td className="p-2">{activity.contactName ?? "—"}</td>
                <td className="p-2">{activity.dealTitle ?? "—"}</td>
                <td className="p-2">
                  {getActivityStatusLabel(activity.status)}
                </td>
                <td className="p-2">
                  {getActivityPriorityLabel(activity.priority)}
                </td>
                {moduleType === "TASK" ? (
                  <td className="p-2">
                    {formatActivityDate(activity.dueAt)}
                  </td>
                ) : null}
                {moduleType === "MEETING" ? (
                  <>
                    <td className="p-2">
                      {formatActivityDateTime(activity.startAt)}
                    </td>
                    <td className="p-2">
                      {formatActivityDateTime(activity.endAt)}
                    </td>
                    <td className="p-2">{activity.location ?? "—"}</td>
                  </>
                ) : null}
                {moduleType === "CALL" ? (
                  <>
                    <td className="p-2">
                      {formatActivityDateTime(activity.startAt)}
                    </td>
                    <td className="p-2 text-right">
                      {activity.durationMinutes !== null
                        ? `${activity.durationMinutes} min`
                        : "—"}
                    </td>
                    <td className="p-2">
                      {getCallDirectionLabel(activity.callDirection)}
                    </td>
                    <td className="p-2">{activity.callResult ?? "—"}</td>
                  </>
                ) : null}
                <td className="p-2">
                  {activity.owner?.name ?? "Unassigned"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

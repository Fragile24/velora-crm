"use client";

import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
import { apiFetch } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  getActivityPriorityLabel,
  getActivityStatusLabel,
  getCallDirectionLabel,
  getLocalizedActivityModuleConfig,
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
  const searchParams = useSearchParams();
  const { tenantSlug, activeTenant } = useTenant();
  const { tr, locale, formatDate, formatDateTime } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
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
          err instanceof Error ? err.message : "__load_printable_failed__",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [config.basePath, idsParam, queryString, tenantSlug]);

  const resolvedError =
    error === "__load_printable_failed__"
      ? tr("Unable to load printable data", "Không thể tải dữ liệu in")
      : error;

  return (
    <div className="mx-auto w-full max-w-6xl bg-white p-6 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Button
          render={<Link href={config.basePath} />}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span>
            {tr(
              `Back to ${config.plural}`,
              `Quay lại ${config.plural.toLowerCase()}`,
            )}
          </span>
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
              `Velora CRM — ${config.plural} Print View`,
              `Velora CRM — Bản in ${config.plural.toLowerCase()}`,
            )}
          </h1>
          <p className="text-xs text-slate-600">
            {tr("Workspace", "Không gian làm việc")}:{" "}
            {activeTenant?.name ?? tenantSlug} · {activities.length}{" "}
            {locale === "vi"
              ? config.plural.toLowerCase()
              : activities.length === 1
                ? config.singular.toLowerCase()
                : config.plural.toLowerCase()}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {tr("Generated", "Tạo lúc")}{" "}
          {isClient ? formatDateTime(printedAt) : "—"}
        </p>
      </header>

      {resolvedError ? (
        <p role="alert" className="text-sm text-red-600">
          {resolvedError}
        </p>
      ) : loading ? (
        <p className="text-sm text-slate-500">
          {tr("Loading printable data…", "Đang tải dữ liệu in…")}
        </p>
      ) : (
        <table className="print-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2 font-semibold">{config.subjectLabel}</th>
              <th className="p-2 font-semibold">{tr("Account", "Công ty")}</th>
              <th className="p-2 font-semibold">{tr("Contact", "Liên hệ")}</th>
              <th className="p-2 font-semibold">{tr("Deal", "Cơ hội")}</th>
              <th className="p-2 font-semibold">
                {tr("Status", "Trạng thái")}
              </th>
              <th className="p-2 font-semibold">
                {tr("Priority", "Mức ưu tiên")}
              </th>
              {moduleType === "TASK" ? (
                <th className="p-2 font-semibold">
                  {tr("Due Date", "Hạn hoàn thành")}
                </th>
              ) : null}
              {moduleType === "MEETING" ? (
                <>
                  <th className="p-2 font-semibold">
                    {tr("Start", "Bắt đầu")}
                  </th>
                  <th className="p-2 font-semibold">
                    {tr("End", "Kết thúc")}
                  </th>
                  <th className="p-2 font-semibold">
                    {tr("Location", "Địa điểm")}
                  </th>
                </>
              ) : null}
              {moduleType === "CALL" ? (
                <>
                  <th className="p-2 font-semibold">
                    {tr("Call Start", "Thời điểm gọi")}
                  </th>
                  <th className="p-2 text-right font-semibold">
                    {tr("Duration", "Thời lượng")}
                  </th>
                  <th className="p-2 font-semibold">
                    {tr("Direction", "Hướng gọi")}
                  </th>
                  <th className="p-2 font-semibold">
                    {tr("Result", "Kết quả")}
                  </th>
                </>
              ) : null}
              <th className="p-2 font-semibold">
                {tr("Assigned To", "Người phụ trách")}
              </th>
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
                  {getActivityStatusLabel(activity.status, locale)}
                </td>
                <td className="p-2">
                  {getActivityPriorityLabel(activity.priority, locale)}
                </td>
                {moduleType === "TASK" ? (
                  <td className="p-2">
                    {activity.dueAt ? formatDate(activity.dueAt) : "—"}
                  </td>
                ) : null}
                {moduleType === "MEETING" ? (
                  <>
                    <td className="p-2">
                      {activity.startAt ? formatDateTime(activity.startAt) : "—"}
                    </td>
                    <td className="p-2">
                      {activity.endAt ? formatDateTime(activity.endAt) : "—"}
                    </td>
                    <td className="p-2">{activity.location ?? "—"}</td>
                  </>
                ) : null}
                {moduleType === "CALL" ? (
                  <>
                    <td className="p-2">
                      {activity.startAt ? formatDateTime(activity.startAt) : "—"}
                    </td>
                    <td className="p-2 text-right">
                      {activity.durationMinutes !== null
                        ? tr(
                            `${activity.durationMinutes} min`,
                            `${activity.durationMinutes} phút`,
                          )
                        : "—"}
                    </td>
                    <td className="p-2">
                      {getCallDirectionLabel(activity.callDirection, locale)}
                    </td>
                    <td className="p-2">{activity.callResult ?? "—"}</td>
                  </>
                ) : null}
                <td className="p-2">
                  {activity.owner?.name ?? tr("Unassigned", "Chưa phân công")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

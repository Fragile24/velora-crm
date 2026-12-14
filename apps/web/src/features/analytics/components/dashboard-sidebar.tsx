"use client";

import { Input, InputClear, InputGroup } from "@ui-sdk/react/input";
import {
  BarChart3Icon,
  LayoutGridIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { AnalyticsDashboardSummary } from "../analytics.types";

interface DashboardSidebarProps {
  dashboards: AnalyticsDashboardSummary[];
  activeDashboardId: string | null;
  canManage: boolean;
  onSelect: (id: string) => void;
  onToggleStar: (id: string) => void;
  onCreateClick: () => void;
}

export function DashboardSidebar({
  dashboards,
  activeDashboardId,
  canManage,
  onSelect,
  onToggleStar,
  onCreateClick,
}: DashboardSidebarProps) {
  const { tr } = useI18n();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dashboards;
    return dashboards.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.description ?? "").toLowerCase().includes(q),
    );
  }, [dashboards, query]);

  const starred = filtered.filter((d) => d.starred);
  const systemDashboards = filtered.filter((d) => d.isSystem);
  const customDashboards = filtered.filter((d) => !d.isSystem);

  return (
    <aside
      aria-label={tr(
        "Analytics dashboards directory",
        "Danh mục bảng điều khiển phân tích",
      )}
      className="no-print flex w-full shrink-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:w-68"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3Icon
            className="h-4 w-4 text-slate-600"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-900">
            {tr("Dashboards", "Bảng điều khiển")}
          </h2>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-700 px-2.5 text-xs font-medium text-white hover:bg-blue-800"
          >
            <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr("New", "Tạo mới")}</span>
          </button>
        ) : null}
      </div>

      <InputGroup className="flex h-9 items-center rounded-md border border-slate-300 bg-white px-2.5">
        <SearchIcon
          className="h-3.5 w-3.5 shrink-0 text-slate-400"
          aria-hidden="true"
        />
        <Input
          value={query}
          onValueChange={setQuery}
          placeholder={tr("Search dashboards…", "Tìm kiếm bảng điều khiển…")}
          aria-label={tr("Search dashboards", "Tìm kiếm bảng điều khiển")}
          className="h-full w-full border-0 bg-transparent px-2 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-none"
        />
        {query ? (
          <InputClear
            aria-label={tr("Clear search", "Xóa tìm kiếm")}
            className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
          >
            <XIcon className="h-3 w-3" aria-hidden="true" />
          </InputClear>
        ) : null}
      </InputGroup>

      <div className="flex-1 space-y-5 overflow-y-auto">
        {starred.length > 0 ? (
          <DashboardGroup
            title={tr("Starred", "Đã gắn sao")}
            items={starred}
            activeDashboardId={activeDashboardId}
            onSelect={onSelect}
            onToggleStar={onToggleStar}
          />
        ) : null}

        <DashboardGroup
          title={tr("Standard Dashboards", "Bảng điều khiển chuẩn")}
          items={systemDashboards}
          activeDashboardId={activeDashboardId}
          onSelect={onSelect}
          onToggleStar={onToggleStar}
        />

        <DashboardGroup
          title={tr("Custom Dashboards", "Bảng điều khiển tùy chỉnh")}
          items={customDashboards}
          emptyLabel={tr(
            "No custom dashboards yet.",
            "Chưa có bảng điều khiển tùy chỉnh nào.",
          )}
          activeDashboardId={activeDashboardId}
          onSelect={onSelect}
          onToggleStar={onToggleStar}
        />
      </div>
    </aside>
  );
}

function DashboardGroup({
  title,
  items,
  emptyLabel,
  activeDashboardId,
  onSelect,
  onToggleStar,
}: {
  title: string;
  items: AnalyticsDashboardSummary[];
  emptyLabel?: string;
  activeDashboardId: string | null;
  onSelect: (id: string) => void;
  onToggleStar: (id: string) => void;
}) {
  const { locale } = useI18n();

  return (
    <section className="space-y-1">
      <h3 className="px-2 text-xs font-medium text-slate-500">
        {title}
      </h3>
      {items.length === 0 && emptyLabel ? (
        <p className="px-2 py-2 text-xs text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="space-y-0.5">
          {items.map((item) => {
            const isActive = item.id === activeDashboardId;
            return (
              <li
                key={item.id}
                className="group flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {item.visibility === "ONLY_ME" ? (
                      <LockIcon
                        className="h-3.5 w-3.5 shrink-0 opacity-70"
                        aria-hidden="true"
                      />
                    ) : item.visibility === "CUSTOM" ? (
                      <UsersIcon
                        className="h-3.5 w-3.5 shrink-0 opacity-70"
                        aria-hidden="true"
                      />
                    ) : (
                      <LayoutGridIcon
                        className="h-3.5 w-3.5 shrink-0 opacity-70"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] opacity-65 tabular-nums">
                    {item.widgetCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleStar(item.id)}
                  aria-label={
                    item.starred
                      ? locale === "vi"
                        ? `Bỏ gắn sao ${item.name}`
                        : `Unstar ${item.name}`
                      : locale === "vi"
                        ? `Gắn sao ${item.name}`
                        : `Star ${item.name}`
                  }
                  aria-pressed={item.starred}
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-opacity ${
                    item.starred
                      ? "text-amber-500 opacity-100"
                      : "text-slate-400 opacity-0 group-hover:opacity-100 hover:text-slate-700 focus-visible:opacity-100"
                  }`}
                >
                  <StarIcon
                    className="h-3.5 w-3.5"
                    fill={item.starred ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

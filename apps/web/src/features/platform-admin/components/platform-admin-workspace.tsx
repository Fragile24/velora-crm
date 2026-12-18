"use client";

import {
  Building2Icon,
  RefreshCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchPlatformTenantDetail,
  fetchPlatformTenants,
} from "../platform-admin.api";
import type {
  PlatformOverviewSummary,
  PlatformTenantDetail,
  PlatformTenantListItem,
} from "../platform-admin.types";
import { PlatformUsersTab } from "./platform-users-tab";
import { SiteReleaseControlCard } from "./site-release-control-card";
import { TenantInspectorPanel } from "./tenant-inspector-panel";

export function PlatformAdminWorkspace() {
  const { sessionUser } = useTenant();
  const { locale } = useI18n();
  const isVi = locale === "vi";

  const isPlatformAdmin = Boolean(sessionUser?.isPlatformAdmin);
  const isBillingReviewer = Boolean(sessionUser?.isBillingReviewer);
  const canOpenConsole = isPlatformAdmin || isBillingReviewer;

  const [section, setSection] = useState<"workspaces" | "users">("workspaces");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [summary, setSummary] = useState<PlatformOverviewSummary | null>(null);
  const [tenants, setTenants] = useState<PlatformTenantListItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listTick, setListTick] = useState(0);

  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [detail, setDetail] = useState<PlatformTenantDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailTick, setDetailTick] = useState(0);

  const triggerReloadTenants = useCallback(() => {
    setLoadingList(true);
    setListError(null);
    setListTick((n) => n + 1);
  }, []);

  const triggerReloadDetail = useCallback(async () => {
    setLoadingDetail(true);
    setDetailError(null);
    setDetailTick((n) => n + 1);
    setListTick((n) => n + 1);
  }, []);

  const selectTenant = useCallback((tenantId: string) => {
    setSelectedTenantId(tenantId);
    setDetail(null);
    setLoadingDetail(true);
    setDetailError(null);
  }, []);

  useEffect(() => {
    if (!canOpenConsole) return;
    let active = true;
    fetchPlatformTenants({
      search: submittedSearch,
      plan: planFilter,
      status: statusFilter,
    })
      .then((data) => {
        if (!active) return;
        setSummary(data.summary);
        setTenants(data.tenants);
        setListError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setListError(
          getErrorMessage(
            err,
            "Could not load platform workspaces.",
            "Không thể tải danh sách không gian làm việc.",
            locale,
          ),
        );
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [canOpenConsole, isPlatformAdmin, listTick, locale, planFilter, statusFilter, submittedSearch]);

  useEffect(() => {
    if (!selectedTenantId || !canOpenConsole) return;
    let active = true;
    fetchPlatformTenantDetail(selectedTenantId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setDetailError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDetailError(
          getErrorMessage(
            err,
            "Could not load workspace details.",
            "Không thể tải chi tiết không gian làm việc.",
            locale,
          ),
        );
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [canOpenConsole, detailTick, isPlatformAdmin, locale, selectedTenantId]);

  if (!canOpenConsole) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="crm-surface-card w-full max-w-md rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-6">
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <ShieldAlertIcon className="h-5 w-5 text-red-600" aria-hidden="true" />
            <h1 className="text-base font-semibold">
              {isVi ? "Không có quyền quản trị hệ thống" : "Platform admin access required"}
            </h1>
          </div>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {isVi
              ? "Tài khoản hiện tại không nằm trong danh sách quản trị viên hệ thống."
              : "Your account is not authorized to open the platform operations console."}
          </p>
          <div className="mt-5">
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] no-underline hover:bg-[var(--accent-hover)]"
            >
              {isVi ? "Về trang chủ" : "Back to workspace"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setLoadingList(true);
    setSubmittedSearch(search);
  };

  return (
    <div className="flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {isVi ? "Quản trị hệ thống" : "Platform admin"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {isVi
              ? "Kiểm tra, sửa lỗi dữ liệu, cấp gói dịch vụ và hỗ trợ tài khoản cho mọi không gian làm việc."
              : "Inspect workspaces, repair corrupted state, override plans, and rescue locked-out accounts."}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-control)] bg-[var(--surface-control)] p-0.5">
          <button
            type="button"
            onClick={() => setSection("workspaces")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium ${
              section === "workspaces"
                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Building2Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isVi ? "Không gian làm việc" : "Workspaces"}</span>
          </button>
          {isPlatformAdmin ? (
          <button
            type="button"
            onClick={() => setSection("users")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium ${
              section === "users"
                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <UsersIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isVi ? "Người dùng" : "Users"}</span>
          </button>
          ) : null}
        </div>
      </header>

      {isPlatformAdmin ? <SiteReleaseControlCard /> : null}

      {summary ? (
        <section
          aria-label={isVi ? "Tổng quan nền tảng" : "Platform summary"}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">
              {isVi ? "Tổng tổ chức" : "Workspaces"}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {summary.totalTenants}
            </p>
          </div>
          <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">
              {isVi ? "Đang tạm ngưng" : "Suspended"}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {summary.suspendedTenants}
            </p>
          </div>
          <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">
              {isVi ? "Gói trả phí" : "Paid workspaces"}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {summary.paidTenants}
            </p>
          </div>
          <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">
              {isVi ? "Chuyển khoản chờ duyệt" : "Open bank transfers"}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {summary.pendingBankPayments}
            </p>
          </div>
          <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">
              {isVi ? "Tổng người dùng" : "Total users"}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {summary.totalUsers}
            </p>
          </div>
        </section>
      ) : null}

      {section === "users" ? (
        <PlatformUsersTab
          onSelectTenant={(tenantId) => {
            setSection("workspaces");
            selectTenant(tenantId);
          }}
        />
      ) : (
        <div className="space-y-5">
          {/* Search & Filters */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative min-w-60 flex-1">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isVi
                    ? "Tìm theo tên, slug hoặc mã tổ chức…"
                    : "Search by workspace name, slug, or ID…"
                }
                className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] pr-3 pl-9 text-sm text-[var(--text-primary)]"
              />
            </div>

            <select
              aria-label={isVi ? "Lọc theo gói" : "Filter by plan"}
              value={planFilter}
              onChange={(e) => {
                setLoadingList(true);
                setPlanFilter(e.target.value);
              }}
              className="h-9 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="">{isVi ? "Mọi gói" : "All plans"}</option>
              <option value="FREE">
                {isVi ? "Starter (Miễn phí)" : "Starter (FREE)"}
              </option>
              <option value="PRO">
                {isVi ? "Growth (Chuyên nghiệp)" : "Growth (PRO)"}
              </option>
              <option value="ENTERPRISE">
                {isVi ? "Scale (Doanh nghiệp)" : "Scale (ENTERPRISE)"}
              </option>
            </select>

            <select
              aria-label={isVi ? "Lọc theo trạng thái" : "Filter by status"}
              value={statusFilter}
              onChange={(e) => {
                setLoadingList(true);
                setStatusFilter(e.target.value);
              }}
              className="h-9 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="">{isVi ? "Mọi trạng thái" : "All statuses"}</option>
              <option value="ACTIVE">{isVi ? "Hoạt động" : "Active"}</option>
              <option value="SUSPENDED">
                {isVi ? "Tạm ngưng" : "Suspended"}
              </option>
            </select>

            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              {isVi ? "Tìm" : "Search"}
            </button>

            <button
              type="button"
              onClick={triggerReloadTenants}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
            >
              <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isVi ? "Làm mới" : "Refresh"}</span>
            </button>
          </form>

          {listError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <span>{listError}</span>
              <button
                type="button"
                onClick={triggerReloadTenants}
                className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700"
              >
                {isVi ? "Thử lại" : "Try again"}
              </button>
            </div>
          ) : null}

          {detailError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {detailError}
            </div>
          ) : null}

          {selectedTenantId && detail ? (
            <TenantInspectorPanel
              detail={detail}
              loading={loadingDetail}
              canManageWorkspace={isPlatformAdmin}
              onReload={triggerReloadDetail}
              onDetailUpdated={(next) => {
                setDetail(next);
                setListTick((n) => n + 1);
              }}
              onClose={() => {
                setSelectedTenantId(null);
                setDetail(null);
              }}
            />
          ) : selectedTenantId && loadingDetail ? (
            <div className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-8 text-center text-sm text-[var(--text-muted)]">
              {isVi
                ? "Đang tải chi tiết không gian làm việc…"
                : "Loading workspace details…"}
            </div>
          ) : null}

          {/* Workspaces Directory */}
          <div className="crm-surface-card overflow-x-auto rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)]">
            {loadingList ? (
              <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                {isVi ? "Đang tải danh sách tổ chức…" : "Loading workspaces…"}
              </div>
            ) : tenants.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                {isVi
                  ? "Không tìm thấy không gian làm việc nào."
                  : "No matching workspaces found."}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">
                      {isVi ? "Không gian làm việc" : "Workspace"}
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      {isVi ? "Gói" : "Plan"}
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      {isVi ? "Thành viên" : "Members"}
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      {isVi ? "Trạng thái" : "Status"}
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      {isVi ? "Thao tác" : "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {tenants.map((item) => {
                    const isSelected = item.id === selectedTenantId;
                    return (
                      <tr
                        key={item.id}
                        className={
                          isSelected ? "bg-[var(--surface-hover)]" : undefined
                        }
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {item.name}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">
                            {item.slug}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          <span className="font-medium">{item.plan}</span>
                          {item.subscriptionPeriodEnd ? (
                            <div className="font-mono text-[11px] text-[var(--text-muted)]">
                              {new Date(
                                item.subscriptionPeriodEnd,
                              ).toLocaleDateString()}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                          {item.activeMemberCount} / {item.memberCount}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.status === "SUSPENDED" ? (
                              <span className="rounded bg-red-50 px-2 py-0.5 font-medium text-red-700">
                                {isVi ? "Tạm ngưng" : "Suspended"}
                              </span>
                            ) : (
                              <span className="text-[var(--text-secondary)]">
                                {isVi ? "Hoạt động" : "Active"}
                              </span>
                            )}
                            {item.pendingPaymentCount > 0 ? (
                              <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                                {isVi
                                  ? `${item.pendingPaymentCount} chờ duyệt`
                                  : `${item.pendingPaymentCount} pending`}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => selectTenant(item.id)}
                            className="inline-flex h-8 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)]"
                          >
                            {isVi ? "Quản lý" : "Manage"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

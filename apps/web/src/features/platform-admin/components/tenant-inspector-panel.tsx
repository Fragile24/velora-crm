"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { RefreshCwIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { PlatformTenantDetail } from "../platform-admin.types";
import { TenantBillingTab } from "./tenant-billing-tab";
import { TenantHealthTab } from "./tenant-health-tab";
import { TenantMembersTab } from "./tenant-members-tab";

interface TenantInspectorPanelProps {
  detail: PlatformTenantDetail;
  loading: boolean;
  canManageWorkspace?: boolean;
  onReload: () => Promise<void>;
  onDetailUpdated: (next: PlatformTenantDetail) => void;
  onClose: () => void;
}

export function TenantInspectorPanel({
  detail,
  loading,
  canManageWorkspace = true,
  onReload,
  onDetailUpdated,
  onClose,
}: TenantInspectorPanelProps) {
  const { locale } = useI18n();
  const isVi = locale === "vi";
  const [tab, setTab] = useState(() =>
    canManageWorkspace ? "health" : "billing",
  );
  const activeTab = canManageWorkspace ? tab : "billing";

  const members = detail.members ?? [];
  const diagnostics = detail.diagnostics ?? [];
  const auditLogs = detail.auditLogs ?? [];
  const errorCount = diagnostics.length;
  const billingTabKey = `${detail.tenant.id}:${detail.tenant.plan}:${detail.subscription?.status ?? ""}:${detail.subscription?.interval ?? ""}:${detail.subscription?.currentPeriodEnd ?? ""}:${detail.subscription?.currentPeriodStart ?? ""}`;

  return (
    <section
      aria-label={detail.tenant.name}
      className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold text-[var(--text-primary)]">
              {detail.tenant.name}
            </h2>
            {detail.tenant.status === "SUSPENDED" ? (
              <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                {isVi ? "Tạm ngưng" : "Suspended"}
              </span>
            ) : null}
            {errorCount > 0 ? (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                {isVi
                  ? `${errorCount} cảnh báo dữ liệu`
                  : `${errorCount} issue(s)`}
              </span>
            ) : null}
          </div>
          <p className="font-mono text-xs text-[var(--text-muted)]">
            {detail.tenant.slug} · {detail.tenant.id} · {detail.tenant.plan}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void onReload()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-50"
          >
            <RefreshCwIcon
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isVi ? "Làm mới" : "Refresh"}</span>
          </button>
          <button
            type="button"
            aria-label={isVi ? "Đóng bảng chi tiết" : "Close details"}
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <Tabs
        value={activeTab}
        onValueChange={(next) => {
          if (typeof next === "string" && next) setTab(next);
        }}
        activation="manual"
        className="mt-4 space-y-5"
      >
        <TabsList
          aria-label={
            isVi
              ? "Các mục vận hành không gian làm việc"
              : "Workspace operations sections"
          }
          className="org-tablist flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)]"
        >
          {canManageWorkspace ? (
            <TabsTab value="health" className="org-tab">
              {isVi ? "Sức khỏe & cài đặt" : "Health & settings"}
            </TabsTab>
          ) : null}
          {canManageWorkspace ? (
            <TabsTab value="members" className="org-tab">
              {isVi
                ? `Thành viên (${members.length})`
                : `Members (${members.length})`}
            </TabsTab>
          ) : null}
          <TabsTab value="billing" className="org-tab">
            {isVi ? "Gói & thanh toán" : "Plan & billing"}
          </TabsTab>
          {canManageWorkspace ? (
            <TabsTab value="audit" className="org-tab">
              {isVi ? "Nhật ký" : "Audit log"}
            </TabsTab>
          ) : null}
        </TabsList>

        {canManageWorkspace ? (
          <TabsPanel value="health">
            <TenantHealthTab
              key={billingTabKey}
              detail={detail}
              onDetailUpdated={onDetailUpdated}
              onReload={onReload}
            />
          </TabsPanel>
        ) : null}

        {canManageWorkspace ? (
          <TabsPanel value="members">
            <TenantMembersTab
              key={detail.tenant.id}
              detail={detail}
              onDetailUpdated={onDetailUpdated}
              onReload={onReload}
            />
          </TabsPanel>
        ) : null}

        <TabsPanel value="billing">
          <TenantBillingTab
            key={billingTabKey}
            detail={detail}
            canManagePlan={canManageWorkspace}
            onDetailUpdated={onDetailUpdated}
          />
        </TabsPanel>

        {canManageWorkspace ? (
          <TabsPanel value="audit">
            {auditLogs.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                {isVi ? "Chưa có nhật ký kiểm toán." : "No audit entries recorded."}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] text-xs">
                {auditLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div className="space-y-0.5">
                      <p className="font-mono font-medium text-[var(--text-primary)]">
                        {entry.action}
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        {entry.targetLabel ?? entry.targetType}
                        {entry.actorEmail ? ` · ${entry.actorEmail}` : ""}
                      </p>
                    </div>
                    <time className="font-mono text-[11px] text-[var(--text-muted)]">
                      {new Date(entry.createdAt).toLocaleString()}
                    </time>
                  </div>
                ))}
              </div>
            )}
          </TabsPanel>
        ) : null}
      </Tabs>
    </section>
  );
}

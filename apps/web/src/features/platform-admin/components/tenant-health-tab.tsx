"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  WrenchIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  runPlatformTenantRepairs,
  updatePlatformTenant,
} from "../platform-admin.api";
import type {
  PlatformTenantDetail,
  RepairActionKey,
  TenantRepairResult,
  TenantStatusCode,
} from "../platform-admin.types";

const CURRENCIES = [
  "USD",
  "VND",
  "EUR",
  "GBP",
  "JPY",
  "CAD",
  "AUD",
  "SGD",
  "CHF",
  "BRL",
] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TenantHealthTabProps {
  detail: PlatformTenantDetail;
  onDetailUpdated: (next: PlatformTenantDetail) => void;
  onReload: () => Promise<void>;
}

export function TenantHealthTab({
  detail,
  onDetailUpdated,
  onReload,
}: TenantHealthTabProps) {
  const { locale } = useI18n();
  const isVi = locale === "vi";

  const [name, setName] = useState(detail.tenant.name);
  const [slug, setSlug] = useState(detail.tenant.slug);
  const [status, setStatus] = useState<TenantStatusCode>(detail.tenant.status);
  const [defaultLocale, setDefaultLocale] = useState(detail.tenant.defaultLocale);
  const [timezone, setTimezone] = useState(detail.tenant.timezone);
  const [defaultCurrency, setDefaultCurrency] = useState(
    detail.tenant.defaultCurrency,
  );
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [reassignOwnerId, setReassignOwnerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [repairReport, setRepairReport] = useState<TenantRepairResult | null>(
    null,
  );

  const members = detail.members ?? [];
  const diagnostics = detail.diagnostics ?? [];
  const counts = detail.counts ?? {
    leads: 0,
    contacts: 0,
    accounts: 0,
    deals: 0,
    activities: 0,
    campaigns: 0,
    notes: 0,
    documents: 0,
    dashboards: 0,
    storageBytes: 0,
  };
  const activeMembers = members.filter((m) => m.status === "ACTIVE");

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updatePlatformTenant(detail.tenant.id, {
        name,
        slug,
        status,
        defaultLocale,
        timezone,
        defaultCurrency,
        reason: reason.trim() || undefined,
      });
      onDetailUpdated(updated);
      setReason("");
      setNotice(
        isVi
          ? "Đã cập nhật thông tin không gian làm việc."
          : "Workspace settings updated.",
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not update workspace settings.",
          "Không thể cập nhật cài đặt không gian làm việc.",
          locale,
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRunRepairs = async (actions?: RepairActionKey[]) => {
    setRepairing(true);
    setError(null);
    setNotice(null);
    try {
      const result = await runPlatformTenantRepairs(detail.tenant.id, {
        actions,
        reassignOrphanedToUserId: reassignOwnerId || null,
        reason: reason.trim() || undefined,
      });
      setRepairReport(result);
      await onReload();
      const totalFixed = result.repaired.reduce(
        (sum, item) => sum + item.fixedCount,
        0,
      );
      setNotice(
        isVi
          ? `Đã hoàn tất kiểm tra và sửa ${totalFixed} mục.`
          : `Repair finished (${totalFixed} item(s) updated).`,
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Repair action failed.",
          "Thao tác sửa lỗi không thành công.",
          locale,
        ),
      );
    } finally {
      setRepairing(false);
    }
  };

  const totalRecords =
    counts.leads +
    counts.contacts +
    counts.accounts +
    counts.deals +
    counts.activities +
    counts.campaigns;

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      {/* Diagnostics & Data Repair */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {isVi ? "Chẩn đoán & sửa dữ liệu" : "Health checks & data repair"}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {isVi
                ? "Phát hiện vai trò hệ thống bị thiếu, gói không đồng bộ, chủ sở hữu mồ côi hoặc lời mời/thanh toán kẹt."
                : "Detect missing system roles, plan mismatches, stuck onboarding, orphaned record owners, or stale requests."}
            </p>
          </div>
          <button
            type="button"
            disabled={repairing}
            onClick={() => void handleRunRepairs()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <WrenchIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {repairing
                ? isVi
                  ? "Đang sửa…"
                  : "Repairing…"
                : isVi
                  ? "Chạy tất cả bản sửa"
                  : "Run all repairs"}
            </span>
          </button>
        </div>

        {diagnostics.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3.5 py-3 text-sm text-[var(--text-secondary)]">
            <CheckCircle2Icon
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>
              {isVi
                ? "Không phát hiện lỗi toàn vẹn dữ liệu nào."
                : "No data integrity issues detected."}
            </span>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
            {diagnostics.map((issue) => (
              <div
                key={issue.code}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangleIcon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      issue.severity === "error"
                        ? "text-red-600"
                        : "text-amber-600"
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {issue.details}
                    </p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {issue.code} · {issue.count}
                    </p>
                  </div>
                </div>
                {issue.repairAction ? (
                  <button
                    type="button"
                    disabled={repairing}
                    onClick={() => void handleRunRepairs([issue.repairAction!])}
                    className="inline-flex h-8 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-50"
                  >
                    {isVi ? "Sửa ngay" : "Fix now"}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {activeMembers.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <label htmlFor="reassign-orphan-owner">
              {isVi
                ? "Khi sửa bản ghi mồ côi, gán chủ sở hữu cho:"
                : "When repairing orphaned records, reassign owner to:"}
            </label>
            <select
              id="reassign-orphan-owner"
              value={reassignOwnerId}
              onChange={(e) => setReassignOwnerId(e.target.value)}
              className="h-8 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2 text-xs text-[var(--text-primary)]"
            >
              <option value="">
                {isVi ? "Để trống (Unassigned)" : "Leave unassigned"}
              </option>
              {activeMembers.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {repairReport ? (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <ul className="space-y-1">
              {repairReport.repaired.map((item) => (
                <li key={item.action}>
                  <span className="font-mono text-[var(--text-muted)]">
                    {item.action}:
                  </span>{" "}
                  {item.summary}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Record & Storage Snapshot */}
      <section className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {isVi ? "Dung lượng & số lượng bản ghi" : "Records & storage"}
        </h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">
              {isVi ? "Tổng bản ghi CRM" : "Total CRM records"}
            </dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
              {totalRecords.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">
              {isVi ? "Tài liệu / Dung lượng" : "Documents / Storage"}
            </dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
              {counts.documents} · {formatBytes(counts.storageBytes)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">
              {isVi ? "Ghi chú" : "Notes"}
            </dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
              {counts.notes.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">
              {isVi ? "Bảng phân tích" : "Dashboards"}
            </dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
              {counts.dashboards.toLocaleString()}
            </dd>
          </div>
        </dl>
      </section>

      {/* Workspace Status & Profile Override */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 border-t border-[var(--border-subtle)] pt-5"
      >
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {isVi
            ? "Trạng thái & cài đặt không gian làm việc"
            : "Workspace status & profile"}
        </h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Tên không gian làm việc" : "Workspace name"}</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Mã định danh (slug)" : "Slug"}</span>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 font-mono text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Trạng thái" : "Status"}</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TenantStatusCode)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="ACTIVE">{isVi ? "Hoạt động" : "Active"}</option>
              <option value="SUSPENDED">
                {isVi ? "Tạm ngưng (Suspended)" : "Suspended"}
              </option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Ngôn ngữ mặc định" : "Default language"}</span>
            <select
              value={defaultLocale}
              onChange={(e) => setDefaultLocale(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="en">{isVi ? "Tiếng Anh (en)" : "English (en)"}</option>
              <option value="vi">Tiếng Việt (vi)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Múi giờ (IANA)" : "Timezone (IANA)"}</span>
            <input
              type="text"
              required
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 font-mono text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Tiền tệ mặc định" : "Default currency"}</span>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
          <span>
            {isVi
              ? "Lý do thay đổi (lưu vào nhật ký kiểm toán)"
              : "Reason for change (logged in audit trail)"}
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isVi
                ? "Ví dụ: Mở khóa sau khi xác minh yêu cầu hỗ trợ"
                : "e.g. Reactivated after support verification"
            }
            className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {saving
              ? isVi
                ? "Đang lưu…"
                : "Saving…"
              : isVi
                ? "Lưu cài đặt"
                : "Save workspace settings"}
          </button>
        </div>
      </form>
    </div>
  );
}

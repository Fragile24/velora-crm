"use client";

import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchAdminReleaseStatus,
  updateAdminReleaseStatus,
} from "../platform-admin.api";
import type { AdminSiteReleaseStatus } from "../platform-admin.types";

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function SiteReleaseControlCard() {
  const { locale } = useI18n();
  const { setReleaseStatus } = useTenant();
  const isVi = locale === "vi";

  const [status, setStatus] = useState<AdminSiteReleaseStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [savingCopy, setSavingCopy] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [titleEn, setTitleEn] = useState("");
  const [titleVi, setTitleVi] = useState("");
  const [messageEn, setMessageEn] = useState("");
  const [messageVi, setMessageVi] = useState("");
  const [launchDate, setLaunchDate] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminReleaseStatus()
      .then((data) => {
        if (!active) return;
        setStatus(data);
        setTitleEn(data.titleEn);
        setTitleVi(data.titleVi);
        setMessageEn(data.messageEn);
        setMessageVi(data.messageVi);
        setLaunchDate(toDateInput(data.launchDate));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          getErrorMessage(
            err,
            "Could not load site release status.",
            "Không thể tải trạng thái phát hành.",
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleRelease = async (nextReleased: boolean) => {
    if (!status) return;
    setToggling(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateAdminReleaseStatus({
        isReleased: nextReleased,
      });
      setStatus(updated);
      setReleaseStatus(updated);
      setNotice(
        nextReleased
          ? isVi
            ? "Trang đã được phát hành công khai cho tất cả người dùng."
            : "Site is now live for all visitors and workspaces."
          : isVi
            ? "Đã chuyển về chế độ Sắp ra mắt. Chỉ quản trị viên hệ thống có thể truy cập ứng dụng."
            : "Switched back to Coming Soon. Only platform admins can access the app.",
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not update site release state.",
          "Không thể cập nhật trạng thái phát hành.",
          locale,
        ),
      );
    } finally {
      setToggling(false);
    }
  };

  const handleSaveCopy = async (event: FormEvent) => {
    event.preventDefault();
    if (!status) return;
    setSavingCopy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateAdminReleaseStatus({
        titleEn,
        titleVi,
        messageEn,
        messageVi,
        launchDate: launchDate
          ? new Date(`${launchDate}T00:00:00.000Z`).toISOString()
          : null,
      });
      setStatus(updated);
      setReleaseStatus(updated);
      setNotice(
        isVi
          ? "Đã lưu nội dung trang Sắp ra mắt."
          : "Coming Soon page copy saved.",
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not save Coming Soon page copy.",
          "Không thể lưu nội dung trang Sắp ra mắt.",
          locale,
        ),
      );
    } finally {
      setSavingCopy(false);
    }
  };

  const isReleased = status?.isReleased ?? false;

  return (
    <section
      aria-label={isVi ? "Công tắc phát hành trang" : "Site release switch"}
      className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {isVi ? "Phát hành công khai" : "Public site release"}
            </h2>
            {!loading ? (
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${
                  isReleased
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {isReleased
                  ? isVi
                    ? "Đang hoạt động công khai"
                    : "Live"
                  : isVi
                    ? "Đang ở chế độ Sắp ra mắt"
                    : "Coming Soon"}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {isReleased
              ? isVi
                ? "Mọi khách truy cập và không gian làm việc đều có thể đăng nhập và sử dụng bình thường."
                : "All visitors and customer workspaces can sign in and use Velora CRM."
              : isVi
                ? "Khách truy cập thấy trang Sắp ra mắt. Bạn vẫn có thể thử nghiệm toàn bộ ứng dụng với tài khoản quản trị viên."
                : "Visitors see the Coming Soon screen. You can continue testing every workspace while signed in as a platform admin."}
          </p>
          {status?.updatedAt ? (
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              {isVi ? "Cập nhật gần nhất:" : "Last updated:"}{" "}
              {new Date(status.updatedAt).toLocaleString()}
              {status.updatedByEmail ? ` · ${status.updatedByEmail}` : ""}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/coming-soon"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-secondary)] no-underline hover:bg-[var(--surface-control-hover)]"
          >
            <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isVi ? "Xem trước" : "Preview page"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setEditorOpen((open) => !open)}
            disabled={!status}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-50"
          >
            <span>{isVi ? "Tùy chỉnh nội dung" : "Customize message"}</span>
            {editorOpen && status ? (
              <ChevronUpIcon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--text-primary)]">
            <span>{isVi ? "Phát hành" : "Release"}</span>
            <Switch
              checked={isReleased}
              disabled={loading || toggling || !status}
              onCheckedChange={(checked) => void handleToggleRelease(checked)}
              className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--border-control)] bg-[var(--surface-muted)] p-0.5 transition-colors disabled:opacity-50 data-checked:border-[var(--accent)] data-checked:bg-[var(--accent)]"
            >
              <SwitchThumb className="block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform data-checked:translate-x-5" />
            </Switch>
          </label>
        </div>
      </div>

      {status && !status.persisted ? (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {isVi
            ? "Trạng thái hiện lưu tạm trong bộ nhớ vì bảng cài đặt chưa được khởi tạo. Hãy áp dụng bản cập nhật cơ sở dữ liệu để lưu vĩnh viễn sau khi khởi động lại."
            : "State is temporarily kept in memory until the latest database update is applied."}
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      {editorOpen && status ? (
        <form
          onSubmit={handleSaveCopy}
          className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>{isVi ? "Tiêu đề (Tiếng Anh)" : "Headline (English)"}</span>
              <input
                type="text"
                required
                maxLength={140}
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>{isVi ? "Tiêu đề (Tiếng Việt)" : "Headline (Vietnamese)"}</span>
              <input
                type="text"
                required
                maxLength={140}
                value={titleVi}
                onChange={(e) => setTitleVi(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>{isVi ? "Nội dung (Tiếng Anh)" : "Message (English)"}</span>
              <textarea
                rows={2}
                required
                maxLength={600}
                value={messageEn}
                onChange={(e) => setMessageEn(e.target.value)}
                className="w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] p-2.5 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>{isVi ? "Nội dung (Tiếng Việt)" : "Message (Vietnamese)"}</span>
              <textarea
                rows={2}
                required
                maxLength={600}
                value={messageVi}
                onChange={(e) => setMessageVi(e.target.value)}
                className="w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] p-2.5 text-sm text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>
                {isVi
                  ? "Ngày dự kiến ra mắt (tùy chọn)"
                  : "Expected launch date (optional)"}
              </span>
              <input
                type="date"
                value={launchDate}
                onChange={(e) => setLaunchDate(e.target.value)}
                className="block h-9 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
              />
            </label>

            <button
              type="submit"
              disabled={savingCopy}
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {savingCopy
                ? isVi
                  ? "Đang lưu…"
                  : "Saving…"
                : isVi
                  ? "Lưu nội dung"
                  : "Save copy"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

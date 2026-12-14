"use client";

import {
  CheckIcon,
  KeyRoundIcon,
  LogOutIcon,
  RefreshCwIcon,
  SearchIcon,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  completePlatformUserOnboarding,
  fetchPlatformUsers,
  resetPlatformUserPassword,
  revokePlatformUserSessions,
} from "../platform-admin.api";
import type { PlatformUserListItem } from "../platform-admin.types";

interface PlatformUsersTabProps {
  onSelectTenant: (tenantId: string) => void;
}

export function PlatformUsersTab({ onSelectTenant }: PlatformUsersTabProps) {
  const { locale } = useI18n();
  const isVi = locale === "vi";

  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [users, setUsers] = useState<PlatformUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [resetTarget, setResetTarget] = useState<PlatformUserListItem | null>(
    null,
  );
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPlatformUsers(submittedSearch)
      .then((list) => {
        if (!active) return;
        setUsers(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          getErrorMessage(
            err,
            "Could not load users.",
            "Không thể tải danh sách người dùng.",
            locale,
          ),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale, refreshTick, submittedSearch]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setSubmittedSearch(search);
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetTarget) return;
    setSavingPassword(true);
    setError(null);
    setNotice(null);
    try {
      const res = await resetPlatformUserPassword(resetTarget.id, {
        newPassword,
        revokeSessions: true,
      });
      setNotice(
        isVi
          ? `Đã đặt lại mật khẩu cho ${resetTarget.email} (thu hồi ${res.sessionsRevoked} phiên).`
          : `Password updated for ${resetTarget.email} (${res.sessionsRevoked} session(s) revoked).`,
      );
      setResetTarget(null);
      setNewPassword("");
      setRefreshTick((n) => n + 1);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not reset password.",
          "Không thể đặt lại mật khẩu.",
          locale,
        ),
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSessions = async (user: PlatformUserListItem) => {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    try {
      const res = await revokePlatformUserSessions(user.id);
      setNotice(
        isVi
          ? `Đã đăng xuất ${res.sessionsRevoked} phiên của ${user.email}.`
          : `Revoked ${res.sessionsRevoked} session(s) for ${user.email}.`,
      );
      setRefreshTick((n) => n + 1);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not revoke sessions.",
          "Không thể thu hồi phiên đăng nhập.",
          locale,
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteOnboarding = async (user: PlatformUserListItem) => {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    try {
      await completePlatformUserOnboarding(user.id);
      setNotice(
        isVi
          ? `Đã đánh dấu hoàn tất thiết lập cho ${user.email}.`
          : `Marked onboarding complete for ${user.email}.`,
      );
      setRefreshTick((n) => n + 1);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not update onboarding status.",
          "Không thể cập nhật trạng thái thiết lập.",
          locale,
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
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
                ? "Tìm theo email, tên hoặc mã người dùng…"
                : "Search by email, name, or user ID…"
            }
            className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] pr-3 pl-9 text-sm text-[var(--text-primary)]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
        >
          {isVi ? "Tìm" : "Search"}
        </button>
        <button
          type="button"
          onClick={triggerReload}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
        >
          <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isVi ? "Làm mới" : "Refresh"}</span>
        </button>
      </form>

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

      {resetTarget ? (
        <form
          onSubmit={handleResetPassword}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {isVi
                ? `Đặt mật khẩu tạm cho ${resetTarget.email}`
                : `Set temporary password for ${resetTarget.email}`}
            </p>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isVi ? "Ít nhất 8 ký tự" : "At least 8 characters"}
              className="h-9 w-full max-w-sm rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setNewPassword("");
              }}
              className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-secondary)]"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] disabled:opacity-50"
            >
              {savingPassword
                ? isVi
                  ? "Đang lưu…"
                  : "Saving…"
                : isVi
                  ? "Đặt mật khẩu"
                  : "Set password"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="crm-surface-card overflow-x-auto rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            {isVi ? "Đang tải danh sách người dùng…" : "Loading users…"}
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            {isVi
              ? "Không tìm thấy người dùng phù hợp."
              : "No matching users found."}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-medium">
                  {isVi ? "Người dùng" : "User"}
                </th>
                <th className="px-4 py-2.5 font-medium">
                  {isVi ? "Không gian làm việc" : "Workspaces"}
                </th>
                <th className="px-4 py-2.5 font-medium">
                  {isVi ? "Phiên hoạt động" : "Sessions"}
                </th>
                <th className="px-4 py-2.5 text-right font-medium">
                  {isVi ? "Thao tác" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((user) => {
                const busy = busyId === user.id;
                return (
                  <tr key={user.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {user.name}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {user.email}
                      </p>
                      {!user.onboardingCompletedAt ? (
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          {isVi
                            ? "Chưa hoàn tất thiết lập"
                            : "Onboarding incomplete"}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {user.memberships.length === 0 ? (
                        <span className="text-[var(--text-muted)]">
                          {isVi ? "Chưa thuộc tổ chức nào" : "No workspace"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {user.memberships.map((m) => (
                            <button
                              key={m.memberId}
                              type="button"
                              onClick={() => onSelectTenant(m.tenantId)}
                              className="rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                            >
                              {m.tenantName} ({m.role})
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                      {user.activeSessions}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {!user.onboardingCompletedAt ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleCompleteOnboarding(user)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                          >
                            <CheckIcon className="h-3 w-3" aria-hidden="true" />
                            <span>{isVi ? "Mở thiết lập" : "Unstick"}</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setResetTarget(user)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                        >
                          <KeyRoundIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{isVi ? "Đổi mật khẩu" : "Password"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || user.activeSessions === 0}
                          onClick={() => void handleRevokeSessions(user)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-40"
                        >
                          <LogOutIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{isVi ? "Đăng xuất" : "Sign out"}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

"use client";

import {
  CheckIcon,
  KeyRoundIcon,
  LogOutIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  addPlatformTenantMember,
  removePlatformTenantMember,
  resetPlatformUserPassword,
  revokePlatformTenantInvitation,
  revokePlatformUserSessions,
  updatePlatformTenantMember,
} from "../platform-admin.api";
import type {
  MemberRoleCode,
  PlatformTenantDetail,
  PlatformTenantMember,
} from "../platform-admin.types";

const ROLES: readonly MemberRoleCode[] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];

interface TenantMembersTabProps {
  detail: PlatformTenantDetail;
  onDetailUpdated: (next: PlatformTenantDetail) => void;
  onReload: () => Promise<void>;
}

export function TenantMembersTab({
  detail,
  onDetailUpdated,
  onReload,
}: TenantMembersTabProps) {
  const { locale } = useI18n();
  const isVi = locale === "vi";
  const members = detail.members ?? [];
  const invitations = detail.invitations ?? [];

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<MemberRoleCode>("MEMBER");
  const [password, setPassword] = useState("");
  const [markOnboarded, setMarkOnboarded] = useState(true);
  const [reason, setReason] = useState("");
  const [adding, setAdding] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [memberToDelete, setMemberToDelete] =
    useState<PlatformTenantMember | null>(null);
  const [passwordResetTarget, setPasswordResetTarget] =
    useState<PlatformTenantMember | null>(null);
  const [tempPassword, setTempPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  const handleAddMember = async (event: FormEvent) => {
    event.preventDefault();
    setAdding(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await addPlatformTenantMember(detail.tenant.id, {
        email: email.trim(),
        name: name.trim() || undefined,
        role,
        password: password || undefined,
        markOnboarded,
        reason: reason.trim() || undefined,
      });
      onDetailUpdated(updated);
      setEmail("");
      setName("");
      setPassword("");
      setReason("");
      setNotice(
        isVi
          ? "Đã thêm hoặc kích hoạt thành viên vào không gian làm việc."
          : "Member added or reactivated in this workspace.",
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not add member.",
          "Không thể thêm thành viên.",
          locale,
        ),
      );
    } finally {
      setAdding(false);
    }
  };

  const handleMemberUpdate = async (
    member: PlatformTenantMember,
    patch: {
      role?: MemberRoleCode;
      status?: "ACTIVE" | "SUSPENDED";
      markOnboarded?: boolean;
    },
  ) => {
    setBusyId(member.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await updatePlatformTenantMember(
        detail.tenant.id,
        member.id,
        patch,
      );
      onDetailUpdated(updated);
      setNotice(
        isVi
          ? `Đã cập nhật thành viên ${member.email}.`
          : `Updated ${member.email}.`,
      );
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not update member.",
          "Không thể cập nhật thành viên.",
          locale,
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRevokeSessions = async (member: PlatformTenantMember) => {
    setBusyId(member.id);
    setError(null);
    setNotice(null);
    try {
      const res = await revokePlatformUserSessions(member.userId);
      await onReload();
      setNotice(
        isVi
          ? `Đã thu hồi ${res.sessionsRevoked} phiên đăng nhập của ${member.email}.`
          : `Revoked ${res.sessionsRevoked} active session(s) for ${member.email}.`,
      );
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

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!passwordResetTarget) return;
    setResettingPassword(true);
    setError(null);
    setNotice(null);
    try {
      const res = await resetPlatformUserPassword(passwordResetTarget.userId, {
        newPassword: tempPassword,
        revokeSessions: true,
      });
      await onReload();
      setNotice(
        isVi
          ? `Đã đặt lại mật khẩu cho ${passwordResetTarget.email} (thu hồi ${res.sessionsRevoked} phiên).`
          : `Password reset for ${passwordResetTarget.email} (${res.sessionsRevoked} session(s) revoked).`,
      );
      setPasswordResetTarget(null);
      setTempPassword("");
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
      setResettingPassword(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    setBusyId(invitationId);
    setError(null);
    setNotice(null);
    try {
      const updated = await revokePlatformTenantInvitation(
        detail.tenant.id,
        invitationId,
      );
      onDetailUpdated(updated);
      setNotice(isVi ? "Đã thu hồi lời mời." : "Invitation revoked.");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not revoke invitation.",
          "Không thể thu hồi lời mời.",
          locale,
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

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

      {/* Direct Add / Reactivate Member */}
      <form
        onSubmit={handleAddMember}
        className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4"
      >
        <div className="flex items-center gap-2">
          <UserPlusIcon
            className="h-4 w-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {isVi
              ? "Thêm hoặc khôi phục thành viên trực tiếp"
              : "Add or restore member directly"}
          </h3>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {isVi
            ? "Bỏ qua giới hạn chỗ ngồi và liên kết mời. Tạo tài khoản mới nếu email chưa tồn tại."
            : "Bypasses seat caps and invitation emails. Creates the user account if the email does not exist yet."}
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@company.com"
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Họ và tên (tùy chọn)" : "Full name (optional)"}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Nguyen"
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>{isVi ? "Vai trò" : "Role"}</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRoleCode)}
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>
              {isVi
                ? "Mật khẩu tạm (tùy chọn, ≥8 ký tự)"
                : "Temp password (optional, 8+ chars)"}
            </span>
            <input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-9 w-full rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={markOnboarded}
              onChange={(e) => setMarkOnboarded(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-control)]"
            />
            <span>
              {isVi
                ? "Đánh dấu đã hoàn tất thiết lập ban đầu"
                : "Mark onboarding complete"}
            </span>
          </label>

          <div className="flex flex-1 items-center justify-end gap-2">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isVi ? "Lý do (tùy chọn)" : "Reason (optional)"}
              className="h-9 w-full max-w-xs rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={adding}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <UserPlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {adding
                  ? isVi
                    ? "Đang thêm…"
                    : "Adding…"
                  : isVi
                    ? "Thêm thành viên"
                    : "Add member"}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Inline password reset drawer */}
      {passwordResetTarget ? (
        <form
          onSubmit={handleResetPassword}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {isVi
                ? `Đặt mật khẩu tạm cho ${passwordResetTarget.email}`
                : `Set temporary password for ${passwordResetTarget.email}`}
            </p>
            <input
              type="password"
              required
              minLength={8}
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              placeholder={
                isVi ? "Ít nhất 8 ký tự" : "At least 8 characters"
              }
              className="h-9 w-full max-w-sm rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPasswordResetTarget(null);
                setTempPassword("");
              }}
              className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3 text-xs font-medium text-[var(--text-secondary)]"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={resettingPassword}
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] disabled:opacity-50"
            >
              {resettingPassword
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

      {/* Members Table */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {isVi
            ? `Thành viên (${members.length})`
            : `Members (${members.length})`}
        </h3>
        <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">
                  {isVi ? "Thành viên" : "Member"}
                </th>
                <th className="px-3 py-2 font-medium">
                  {isVi ? "Vai trò" : "Role"}
                </th>
                <th className="px-3 py-2 font-medium">
                  {isVi ? "Trạng thái" : "Status"}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {isVi ? "Thao tác hỗ trợ" : "Rescue actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {members.map((member) => {
                const busy = busyId === member.id;
                return (
                  <tr key={member.id}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {member.name}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {member.email}
                      </p>
                      {!member.onboardingCompletedAt ? (
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          {isVi
                            ? "Chưa hoàn tất thiết lập ban đầu"
                            : "Onboarding incomplete"}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        aria-label={`Role for ${member.email}`}
                        disabled={busy}
                        value={member.role}
                        onChange={(e) =>
                          void handleMemberUpdate(member, {
                            role: e.target.value as MemberRoleCode,
                          })
                        }
                        className="h-8 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 text-xs text-[var(--text-primary)]"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleMemberUpdate(member, {
                            status:
                              member.status === "ACTIVE"
                                ? "SUSPENDED"
                                : "ACTIVE",
                          })
                        }
                        className={`rounded border px-2 py-1 text-[11px] font-medium disabled:opacity-50 ${
                          member.status === "SUSPENDED"
                            ? "border-amber-300 bg-amber-50 text-amber-800"
                            : "border-[var(--border-control)] bg-[var(--surface-control)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {member.status === "ACTIVE"
                          ? isVi
                            ? "Đang hoạt động"
                            : "Active"
                          : isVi
                            ? "Tạm ngưng"
                            : "Suspended"}
                      </button>
                      <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                        {isVi
                          ? `${member.activeSessions} phiên`
                          : `${member.activeSessions} session(s)`}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {!member.onboardingCompletedAt ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleMemberUpdate(member, {
                                markOnboarded: true,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                          >
                            <CheckIcon className="h-3 w-3" aria-hidden="true" />
                            <span>{isVi ? "Mở thiết lập" : "Unstick"}</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPasswordResetTarget(member)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)]"
                        >
                          <KeyRoundIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{isVi ? "Đổi mật khẩu" : "Password"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || member.activeSessions === 0}
                          onClick={() => void handleRevokeSessions(member)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-control)] bg-[var(--surface-control)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-control-hover)] disabled:opacity-40"
                        >
                          <LogOutIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{isVi ? "Đăng xuất" : "Sign out"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setMemberToDelete(member)}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2Icon className="h-3 w-3" aria-hidden="true" />
                          <span>{isVi ? "Xóa" : "Remove"}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Invitations */}
      {invitations.length > 0 ? (
        <section className="space-y-2.5 border-t border-[var(--border-subtle)] pt-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {isVi
              ? `Lời mời gần đây (${invitations.length})`
              : `Recent invitations (${invitations.length})`}
          </h3>
          <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] text-xs">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <div>
                  <span className="font-mono text-[var(--text-primary)]">
                    {inv.email}
                  </span>
                  <span className="ml-2 text-[var(--text-muted)]">
                    {inv.role} · {inv.status}
                  </span>
                </div>
                {inv.status === "PENDING" ? (
                  <button
                    type="button"
                    disabled={busyId === inv.id}
                    onClick={() => void handleRevokeInvitation(inv.id)}
                    className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {isVi ? "Thu hồi" : "Revoke"}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDeleteDialog
        open={Boolean(memberToDelete)}
        onOpenChange={(open) => {
          if (!open) setMemberToDelete(null);
        }}
        title={
          isVi
            ? `Xóa ${memberToDelete?.email ?? "thành viên"}?`
            : `Remove ${memberToDelete?.email ?? "member"}?`
        }
        description={
          isVi
            ? "Thành viên sẽ mất quyền truy cập ngay lập tức vào không gian làm việc này."
            : "This user will immediately lose access to this workspace."
        }
        onConfirm={async () => {
          if (!memberToDelete) return;
          const updated = await removePlatformTenantMember(
            detail.tenant.id,
            memberToDelete.id,
          );
          onDetailUpdated(updated);
          setMemberToDelete(null);
          setNotice(
            isVi ? "Đã xóa thành viên khỏi không gian làm việc." : "Member removed.",
          );
        }}
      />
    </div>
  );
}

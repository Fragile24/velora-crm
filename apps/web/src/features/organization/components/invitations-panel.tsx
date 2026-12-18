"use client";

import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import {
  BanIcon,
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  MailPlusIcon,
  RefreshCwIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationInvitations,
  resendOrganizationInvitation,
  revokeOrganizationInvitation,
} from "../organization.api";
import { getSystemRoleLabel } from "../organization.i18n";
import type {
  InvitationStatus,
  OrganizationInvitation,
  OrganizationRole,
} from "../organization.types";
import { CopyLinkButton } from "./copy-link-button";
import { InviteMemberDialog } from "./invite-member-dialog";

const STATUS_BADGE_STYLES: Record<InvitationStatus, string> = {
  PENDING: "border-blue-200 bg-blue-50 text-blue-800",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  EXPIRED: "border-amber-200 bg-amber-50 text-amber-900",
  REVOKED: "border-slate-200 bg-slate-100 text-slate-600",
};

interface InvitationsPanelProps {
  roles: OrganizationRole[];
  onDataChanged: () => void;
}

export function InvitationsPanel({
  roles,
  onDataChanged,
}: InvitationsPanelProps) {
  const { tenantSlug, can } = useTenant();
  const { t, tr, locale, formatDateTime } = useI18n();
  const canView = can("invitations:read");
  const canCreate = can("invitations:create");
  const canRevoke = can("invitations:revoke");

  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialogMode, setDialogMode] = useState<"single" | "bulk">("single");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] =
    useState<OrganizationInvitation | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const statusLabels = useMemo<Record<InvitationStatus, string>>(
    () => ({
      PENDING: tr("Pending", "Đang chờ"),
      ACCEPTED: tr("Accepted", "Đã chấp nhận"),
      EXPIRED: tr("Expired", "Đã hết hạn"),
      REVOKED: tr("Revoked", "Đã thu hồi"),
    }),
    [tr],
  );

  const statusFilterOptions = useMemo(
    () => [
      { value: "ALL", label: tr("All statuses", "Tất cả trạng thái") },
      { value: "PENDING", label: statusLabels.PENDING },
      { value: "ACCEPTED", label: statusLabels.ACCEPTED },
      { value: "EXPIRED", label: statusLabels.EXPIRED },
      { value: "REVOKED", label: statusLabels.REVOKED },
    ],
    [statusLabels, tr],
  );

  const load = useCallback(async () => {
    invalidateApiCache();
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    fetchOrganizationInvitations(tenantSlug, {
      status: statusFilter,
      search: search.trim() || undefined,
    })
      .then((data) => {
        if (!active) return;
        setInvitations(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "__load_invitations_error__",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canView, refreshTick, search, statusFilter, tenantSlug]);

  const getInviteUrl = (token: string) => {
    if (typeof window === "undefined") return `/invite/${token}`;
    return `${window.location.origin}/invite/${token}`;
  };

  const handleResend = async (invitation: OrganizationInvitation) => {
    try {
      const updated = await resendOrganizationInvitation(tenantSlug, invitation.id);
      if (updated.emailSent === false) {
        toast.info(
          tr(
            `New invite link generated for ${invitation.email}, but the email could not be sent. Copy the link from the list.`,
            `Đã tạo liên kết mới cho ${invitation.email} nhưng chưa gửi được email. Hãy sao chép liên kết trong danh sách.`,
          ),
        );
      } else {
        toast.success(
          tr(
            `Rotated invite link and extended expiry for ${invitation.email}`,
            `Đã tạo liên kết mới và gia hạn lời mời cho ${invitation.email}`,
          ),
        );
      }
      await load();
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Could not resend invitation", "Không thể gửi lại lời mời"),
      );
    }
  };

  if (!canView) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t("common.noPermission")}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t("org.invites.title")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("org.invites.subtitle")}
            </p>
          </div>

          {canCreate ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={() => {
                  setDialogMode("bulk");
                  setDialogOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <UsersIcon className="h-4 w-4" aria-hidden="true" />
                {t("org.invites.bulkInvite")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setDialogMode("single");
                  setDialogOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <MailPlusIcon className="h-4 w-4" aria-hidden="true" />
                {t("org.invites.sendInvite")}
              </Button>
            </div>
          ) : null}
        </div>

        <search className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label={tr(
                "Search invitations by email",
                "Tìm kiếm lời mời theo email",
              )}
              value={search}
              onValueChange={setSearch}
              placeholder={tr(
                "Filter invitations by email…",
                "Lọc lời mời theo email…",
              )}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-9 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900"
            />
          </div>

          <div className="w-44">
            <Select
              items={statusFilterOptions}
              value={statusFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setStatusFilter(next);
              }}
            >
              <SelectTrigger
                aria-label={tr(
                  "Filter invitations by status",
                  "Lọc lời mời theo trạng thái",
                )}
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {statusFilterOptions.map((item) => (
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
        </search>

        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error === "__load_invitations_error__"
              ? tr("Failed to load invitations", "Không thể tải danh sách lời mời")
              : error}
          </p>
        ) : null}

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">
                  {tr("Invited Email", "Email được mời")}
                </th>
                <th className="px-4 py-2.5">{tr("Role", "Vai trò")}</th>
                <th className="px-4 py-2.5">{tr("Status", "Trạng thái")}</th>
                <th className="px-4 py-2.5">{tr("Invited By", "Người mời")}</th>
                <th className="px-4 py-2.5">{tr("Expires", "Hết hạn")}</th>
                <th className="px-4 py-2.5 text-right">{tr("Actions", "Thao tác")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    {t("common.loading")}
                  </td>
                </tr>
              ) : invitations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    {tr(
                      "No invitations match the current filter.",
                      "Không có lời mời nào khớp với bộ lọc hiện tại.",
                    )}
                  </td>
                </tr>
              ) : (
                invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {inv.email}
                      </div>
                      {inv.message ? (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {inv.message}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {getSystemRoleLabel(
                          { baseRole: inv.role, name: inv.roleName },
                          locale,
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[inv.effectiveStatus]}`}
                      >
                        {statusLabels[inv.effectiveStatus]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.invitedBy?.name ?? tr("System", "Hệ thống")}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.acceptedAt
                        ? tr(
                            `Accepted ${formatDateTime(inv.acceptedAt)}`,
                            `Đã chấp nhận ${formatDateTime(inv.acceptedAt)}`,
                          )
                        : formatDateTime(inv.expiresAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.effectiveStatus === "PENDING" && inv.token ? (
                          <>
                            <CopyLinkButton
                              text={getInviteUrl(inv.token)}
                              label={t("org.invites.copyLink")}
                              copiedLabel={t("org.invites.copied")}
                              ariaLabel={tr(
                                `Copy invite link for ${inv.email}`,
                                `Sao chép liên kết mời cho ${inv.email}`,
                              )}
                            />
                            <Link
                              href={`/invite/${inv.token}`}
                              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              title={tr("Open join page", "Mở trang tham gia")}
                            >
                              <ExternalLinkIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {tr("Open", "Mở")}
                            </Link>
                          </>
                        ) : null}

                        {canCreate && inv.effectiveStatus !== "ACCEPTED" ? (
                          <button
                            type="button"
                            onClick={() => void handleResend(inv)}
                            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <RefreshCwIcon
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {t("org.invites.resend")}
                          </button>
                        ) : null}

                        {canRevoke && inv.effectiveStatus === "PENDING" ? (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(inv)}
                            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <BanIcon
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {t("org.invites.revoke")}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InviteMemberDialog
        open={dialogOpen}
        mode={dialogMode}
        roles={roles}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          void load();
          onDataChanged();
        }}
      />

      <ConfirmDeleteDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title={tr("Revoke Invitation?", "Thu hồi lời mời?")}
        description={
          revokeTarget
            ? tr(
                `Revoking the invitation for ${revokeTarget.email} will immediately invalidate their join link.`,
                `Thu hồi lời mời cho ${revokeTarget.email} sẽ vô hiệu hóa ngay liên kết tham gia của họ.`,
              )
            : ""
        }
        confirmLabel={tr("Revoke Invitation", "Thu hồi lời mời")}
        onConfirm={async () => {
          if (!revokeTarget) return;
          await revokeOrganizationInvitation(tenantSlug, revokeTarget.id);
          toast.success(
            tr(
              `Revoked invitation for ${revokeTarget.email}`,
              `Đã thu hồi lời mời cho ${revokeTarget.email}`,
            ),
          );
          setRevokeTarget(null);
          await load();
          onDataChanged();
        }}
      />
    </div>
  );
}

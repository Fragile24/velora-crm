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
import { useCallback, useEffect, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationInvitations,
  resendOrganizationInvitation,
  revokeOrganizationInvitation,
} from "../organization.api";
import type {
  InvitationStatus,
  OrganizationInvitation,
  OrganizationRole,
} from "../organization.types";
import { CopyLinkButton } from "./copy-link-button";
import { InviteMemberDialog } from "./invite-member-dialog";

const STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "EXPIRED", label: "Expired" },
  { value: "REVOKED", label: "Revoked" },
];

const STATUS_BADGE_STYLES: Record<InvitationStatus, string> = {
  PENDING: "border-blue-200 bg-blue-50 text-blue-800",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  EXPIRED: "border-amber-200 bg-amber-50 text-amber-900",
  REVOKED: "border-slate-200 bg-slate-100 text-slate-600",
};

const STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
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
  const { t, formatDateTime } = useI18n();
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
          err instanceof Error ? err.message : "Failed to load invitations",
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
      await resendOrganizationInvitation(tenantSlug, invitation.id);
      toast.success(
        `Rotated invite link and extended expiry for ${invitation.email}`,
      );
      await load();
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not resend invitation",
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
              aria-label="Search invitations by email"
              value={search}
              onValueChange={setSearch}
              placeholder="Filter invitations by email…"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-9 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900"
            />
          </div>

          <div className="w-44">
            <Select
              items={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setStatusFilter(next);
              }}
            >
              <SelectTrigger
                aria-label="Filter invitations by status"
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {STATUS_FILTER_OPTIONS.map((item) => (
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
            {error}
          </p>
        ) : null}

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Invited Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Invited By</th>
                <th className="px-4 py-2.5">Expires</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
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
                    No invitations match the current filter.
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
                        {inv.roleName}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[inv.effectiveStatus]}`}
                      >
                        {STATUS_LABELS[inv.effectiveStatus]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.invitedBy?.name ?? "System"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.acceptedAt
                        ? `Accepted ${formatDateTime(inv.acceptedAt)}`
                        : formatDateTime(inv.expiresAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.effectiveStatus === "PENDING" ? (
                          <>
                            <CopyLinkButton
                              text={getInviteUrl(inv.token)}
                              label={t("org.invites.copyLink")}
                              copiedLabel={t("org.invites.copied")}
                              ariaLabel={`Copy invite link for ${inv.email}`}
                            />
                            <Link
                              href={`/invite/${inv.token}`}
                              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              title="Open join page"
                            >
                              <ExternalLinkIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Open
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
        title="Revoke Invitation?"
        description={
          revokeTarget
            ? `Revoking the invitation for ${revokeTarget.email} will immediately invalidate their join link.`
            : ""
        }
        confirmLabel="Revoke Invitation"
        onConfirm={async () => {
          if (!revokeTarget) return;
          await revokeOrganizationInvitation(tenantSlug, revokeTarget.id);
          toast.success(`Revoked invitation for ${revokeTarget.email}`);
          setRevokeTarget(null);
          await load();
          onDataChanged();
        }}
      />
    </div>
  );
}

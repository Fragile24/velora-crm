"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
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
  CheckIcon,
  ChevronDownIcon,
  CrownIcon,
  PencilIcon,
  SearchIcon,
  ShieldAlertIcon,
  Trash2Icon,
  UserCheckIcon,
  UserPlusIcon,
  UserXIcon,
  XIcon,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationMembers,
  removeOrganizationMember,
  updateOrganizationMember,
} from "../organization.api";
import type {
  OrganizationMember,
  OrganizationRole,
} from "../organization.types";
import { CreateMemberAccountDialog } from "./create-member-account-dialog";
import { TransferOwnershipDialog } from "./transfer-ownership-dialog";

const STATUS_FILTERS = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
];

const ROLE_FILTERS = [
  { value: "ALL", label: "All base roles" },
  { value: "OWNER", label: "Owner" },
  { value: "ADMIN", label: "Admin" },
  { value: "MEMBER", label: "Member" },
  { value: "VIEWER", label: "Viewer" },
];

interface MembersPanelProps {
  roles: OrganizationRole[];
  onDataChanged: () => void;
}

export function MembersPanel({ roles, onDataChanged }: MembersPanelProps) {
  const { tenantSlug, currentActor, can, refreshWorkspace } = useTenant();
  const { t, formatDate } = useI18n();
  const canView = can("members:read");
  const canUpdate = can("members:update");
  const canRemove = can("members:remove");
  const isOwner = currentActor?.baseRole === "OWNER";

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [transferOpen, setTransferOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<OrganizationMember | null>(
    null,
  );
  const [editTarget, setEditTarget] = useState<OrganizationMember | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDept, setEditDept] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const load = useCallback(async () => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    fetchOrganizationMembers(tenantSlug, {
      search: search.trim() || undefined,
      status: statusFilter,
      role: roleFilter,
    })
      .then((data) => {
        if (!active) return;
        setMembers(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load members",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canView, refreshTick, roleFilter, search, statusFilter, tenantSlug]);

  const roleOptions = roles.map((r) => ({
    value: r.id,
    label: r.isSystem ? r.name : `${r.name} (Custom)`,
    baseRole: r.baseRole,
  }));

  const handleRoleChange = async (
    member: OrganizationMember,
    nextRoleId: string,
  ) => {
    try {
      const updated = await updateOrganizationMember(tenantSlug, member.id, {
        organizationRoleId: nextRoleId,
      });
      toast.success(`Updated ${updated.name}'s role to ${updated.roleName}`);
      await Promise.all([load(), refreshWorkspace()]);
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not change member role",
      );
    }
  };

  const handleToggleStatus = async (member: OrganizationMember) => {
    const nextStatus = member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await updateOrganizationMember(tenantSlug, member.id, {
        status: nextStatus,
      });
      toast.success(
        nextStatus === "SUSPENDED"
          ? `Suspended ${member.name}`
          : `Reactivated ${member.name}`,
      );
      await Promise.all([load(), refreshWorkspace()]);
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update member status",
      );
    }
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await updateOrganizationMember(tenantSlug, editTarget.id, {
        jobTitle: editTitle.trim() || null,
        department: editDept.trim() || null,
      });
      toast.success(`Updated ${editTarget.name}'s directory details`);
      setEditTarget(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update member profile",
      );
    } finally {
      setSavingEdit(false);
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
              {t("org.members.title")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("org.members.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUpdate ? (
              <Button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                <UserPlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>Create account</span>
              </Button>
            ) : null}

            {isOwner ? (
              <Button
                type="button"
                onClick={() => setTransferOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 text-sm font-medium text-amber-900 hover:bg-amber-100"
              >
                <CrownIcon className="h-4 w-4" aria-hidden="true" />
                {t("org.members.transferOwnership")}
              </Button>
            ) : null}
          </div>
        </div>

        <search className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Search organization members"
              value={search}
              onValueChange={setSearch}
              placeholder={t("org.members.searchPlaceholder")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900"
            />
          </div>

          <div className="w-44">
            <Select
              items={ROLE_FILTERS}
              value={roleFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setRoleFilter(next);
              }}
            >
              <SelectTrigger
                aria-label="Filter members by role"
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {ROLE_FILTERS.map((item) => (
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

          <div className="w-40">
            <Select
              items={STATUS_FILTERS}
              value={statusFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setStatusFilter(next);
              }}
            >
              <SelectTrigger
                aria-label="Filter members by status"
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {STATUS_FILTERS.map((item) => (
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
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Title & Department</th>
                <th className="px-4 py-2.5">RBAC Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Joined</th>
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
              ) : members.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No members match the current filter.
                  </td>
                </tr>
              ) : (
                members.map((member) => {
                  const isSelf = member.id === currentActor?.memberId;
                  const canEditRole =
                    canUpdate &&
                    roleOptions.length > 0 &&
                    (isOwner || member.role !== "OWNER");
                  const assignableOptions = roleOptions.filter(
                    (opt) => isOwner || opt.baseRole !== "OWNER",
                  );

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700">
                            {member.name
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 font-medium text-slate-900">
                              <span>{member.name}</span>
                              {isSelf ? (
                                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                                  You
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs text-slate-500">
                              {member.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">
                          {member.jobTitle || "—"}
                        </div>
                        {member.department ? (
                          <div className="text-slate-500">
                            {member.department}
                          </div>
                        ) : null}
                      </td>

                      <td className="px-4 py-3">
                        {canEditRole && member.organizationRoleId ? (
                          <Select
                            items={assignableOptions}
                            value={member.organizationRoleId}
                            onValueChange={(next) => {
                              if (
                                typeof next === "string" &&
                                next &&
                                next !== member.organizationRoleId
                              ) {
                                void handleRoleChange(member, next);
                              }
                            }}
                          >
                            <SelectTrigger
                              aria-label={`Role for ${member.name}`}
                              className="inline-flex h-8 min-w-36 items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800"
                            >
                              <SelectValue />
                              <ChevronDownIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            </SelectTrigger>
                            <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                              {assignableOptions.map((item) => (
                                <SelectItem
                                  key={item.value}
                                  value={item.value}
                                  className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-slate-700 data-highlighted:bg-slate-100"
                                >
                                  {item.label}
                                  <SelectItemIndicator>
                                    <CheckIcon className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                                  </SelectItemIndicator>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {member.role === "OWNER" ? (
                              <CrownIcon
                                className="h-3 w-3 text-amber-600"
                                aria-hidden="true"
                              />
                            ) : null}
                            {member.roleName}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={
                            member.status === "ACTIVE"
                              ? "inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                              : "inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700"
                          }
                        >
                          {member.status === "SUSPENDED" ? (
                            <ShieldAlertIcon
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          ) : null}
                          {member.status}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDate(member.joinedAt)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {canUpdate ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditTarget(member);
                                setEditTitle(member.jobTitle ?? "");
                                setEditDept(member.department ?? "");
                              }}
                              aria-label={`Edit details for ${member.name}`}
                              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <PencilIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}

                          {canUpdate &&
                          !isSelf &&
                          (isOwner || member.role !== "OWNER") ? (
                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(member)}
                              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {member.status === "ACTIVE" ? (
                                <>
                                  <UserXIcon
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheckIcon
                                    className="h-3.5 w-3.5 text-emerald-700"
                                    aria-hidden="true"
                                  />
                                  Activate
                                </>
                              )}
                            </button>
                          ) : null}

                          {canRemove &&
                          !isSelf &&
                          (isOwner || member.role !== "OWNER") ? (
                            <button
                              type="button"
                              onClick={() => setRemoveTarget(member)}
                              aria-label={`Remove ${member.name}`}
                              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md border border-red-200 bg-white px-2 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <Trash2Icon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
        <DialogContent className="w-full max-w-md p-6">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Edit Member Profile — {editTarget?.name}
            </DialogTitle>
            <DialogClose
              aria-label="Close edit member dialog"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
            >
              <XIcon className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Job Title
              </FieldLabel>
              <Input
                name="jobTitle"
                value={editTitle}
                onValueChange={setEditTitle}
                placeholder="Account Executive"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Department
              </FieldLabel>
              <Input
                name="department"
                value={editDept}
                onValueChange={setEditDept}
                placeholder="Sales, Operations, Finance…"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </DialogClose>
              <Button
                type="submit"
                disabled={savingEdit}
                className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {savingEdit ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <CreateMemberAccountDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        roles={roles}
        currentActorBaseRole={currentActor?.baseRole}
        onSuccess={async () => {
          await Promise.all([load(), refreshWorkspace()]);
          onDataChanged();
        }}
      />

      <TransferOwnershipDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        members={members}
        onSuccess={() => {
          void load();
          onDataChanged();
        }}
      />

      <ConfirmDeleteDialog
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title="Remove Organization Member?"
        description={
          removeTarget
            ? `Removing ${removeTarget.name} (${removeTarget.email}) revokes their access to this workspace immediately.`
            : ""
        }
        confirmLabel="Remove Member"
        onConfirm={async () => {
          if (!removeTarget) return;
          await removeOrganizationMember(tenantSlug, removeTarget.id);
          toast.success(`Removed ${removeTarget.name} from organization`);
          setRemoveTarget(null);
          await Promise.all([load(), refreshWorkspace()]);
          onDataChanged();
        }}
      />
    </div>
  );
}

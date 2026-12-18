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
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { invalidateApiCache } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  fetchOrganizationMembers,
  removeOrganizationMember,
  updateOrganizationMember,
} from "../organization.api";
import { getSystemRoleLabel } from "../organization.i18n";
import type {
  OrganizationMember,
  OrganizationRole,
} from "../organization.types";
import { CreateMemberAccountDialog } from "./create-member-account-dialog";
import { TransferOwnershipDialog } from "./transfer-ownership-dialog";

interface MembersPanelProps {
  roles: OrganizationRole[];
  onDataChanged: () => void;
}

const ROLE_RANK: Record<string, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export function MembersPanel({ roles, onDataChanged }: MembersPanelProps) {
  const { tenantSlug, currentActor, can, refreshWorkspace } = useTenant();
  const { t, tr, locale, formatDate } = useI18n();
  const canView = can("members:read");
  const canUpdate = can("members:update");
  const canRemove = can("members:remove");
  const isOwner = currentActor?.baseRole === "OWNER";

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [allMembers, setAllMembers] = useState<OrganizationMember[]>([]);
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

  const statusFilters = useMemo(
    () => [
      { value: "ALL", label: tr("All statuses", "Tất cả trạng thái") },
      { value: "ACTIVE", label: tr("Active", "Đang hoạt động") },
      { value: "SUSPENDED", label: tr("Suspended", "Đã tạm ngưng") },
    ],
    [tr],
  );

  const roleFilters = useMemo(
    () => [
      { value: "ALL", label: tr("All base roles", "Tất cả vai trò gốc") },
      { value: "OWNER", label: tr("Owner", "Chủ sở hữu") },
      { value: "ADMIN", label: tr("Admin", "Quản trị viên") },
      { value: "MEMBER", label: tr("Member", "Thành viên") },
      { value: "VIEWER", label: tr("Viewer", "Người xem") },
    ],
    [tr],
  );

  const load = useCallback(async () => {
    invalidateApiCache();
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
        setError(err instanceof Error ? err.message : "__load_members_error__");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canView, refreshTick, roleFilter, search, statusFilter, tenantSlug]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    fetchOrganizationMembers(tenantSlug, {})
      .then((data) => {
        if (active) setAllMembers(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canView, refreshTick, tenantSlug]);

  const actorRank = currentActor ? (ROLE_RANK[currentActor.baseRole] ?? 0) : 0;
  const roleOptions = roles.map((r) => ({
    value: r.id,
    label: r.isSystem
      ? getSystemRoleLabel(r, locale)
      : `${r.name} (${tr("Custom", "Tùy chỉnh")})`,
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
      const roleLabel = getSystemRoleLabel(
        {
          slug: updated.roleSlug,
          baseRole: updated.role,
          isSystem: updated.isSystemRole,
          name: updated.roleName,
        },
        locale,
      );
      toast.success(
        tr(
          `Updated ${updated.name}'s role to ${roleLabel}`,
          `Đã cập nhật vai trò của ${updated.name} thành ${roleLabel}`,
        ),
      );
      await Promise.all([load(), refreshWorkspace()]);
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Could not change member role", "Không thể đổi vai trò thành viên"),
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
          ? tr(`Suspended ${member.name}`, `Đã tạm ngưng ${member.name}`)
          : tr(`Reactivated ${member.name}`, `Đã kích hoạt lại ${member.name}`),
      );
      await Promise.all([load(), refreshWorkspace()]);
      onDataChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr(
              "Could not update member status",
              "Không thể cập nhật trạng thái thành viên",
            ),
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
      toast.success(
        tr(
          `Updated ${editTarget.name}'s directory details`,
          `Đã cập nhật thông tin danh bạ của ${editTarget.name}`,
        ),
      );
      setEditTarget(null);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr(
              "Could not update member profile",
              "Không thể cập nhật hồ sơ thành viên",
            ),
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
                <span>{tr("Create account", "Tạo tài khoản")}</span>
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
              aria-label={tr(
                "Search organization members",
                "Tìm kiếm thành viên tổ chức",
              )}
              value={search}
              onValueChange={setSearch}
              placeholder={t("org.members.searchPlaceholder")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900"
            />
          </div>

          <div className="w-44">
            <Select
              items={roleFilters}
              value={roleFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setRoleFilter(next);
              }}
            >
              <SelectTrigger
                aria-label={tr("Filter members by role", "Lọc thành viên theo vai trò")}
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {roleFilters.map((item) => (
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
              items={statusFilters}
              value={statusFilter}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setStatusFilter(next);
              }}
            >
              <SelectTrigger
                aria-label={tr("Filter members by status", "Lọc thành viên theo trạng thái")}
                className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {statusFilters.map((item) => (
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
            {error === "__load_members_error__"
              ? tr("Failed to load members", "Không thể tải danh sách thành viên")
              : error}
          </p>
        ) : null}

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">{tr("Member", "Thành viên")}</th>
                <th className="px-4 py-2.5">
                  {tr("Title & Department", "Chức danh & Phòng ban")}
                </th>
                <th className="px-4 py-2.5">{tr("Role", "Vai trò")}</th>
                <th className="px-4 py-2.5">{tr("Status", "Trạng thái")}</th>
                <th className="px-4 py-2.5">{tr("Joined", "Ngày tham gia")}</th>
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
              ) : members.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    {tr(
                      "No members match the current filter.",
                      "Không có thành viên nào khớp với bộ lọc hiện tại.",
                    )}
                  </td>
                </tr>
              ) : (
                members.map((member) => {
                  const isSelf = member.id === currentActor?.memberId;
                  const memberRank = ROLE_RANK[member.role] ?? 0;
                  const canManageTarget =
                    isOwner || memberRank < actorRank;
                  const canEditRole =
                    canUpdate &&
                    roleOptions.length > 0 &&
                    canManageTarget &&
                    (isOwner || !isSelf);
                  const assignableOptions = roleOptions.filter(
                    (opt) =>
                      isOwner ||
                      (opt.baseRole !== "OWNER" &&
                        (ROLE_RANK[opt.baseRole] ?? 0) <= actorRank),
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
                                  {tr("You", "Bạn")}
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
                              aria-label={tr(
                                `Role for ${member.name}`,
                                `Vai trò của ${member.name}`,
                              )}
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
                            {getSystemRoleLabel(
                              {
                                slug: member.roleSlug,
                                baseRole: member.role,
                                isSystem: member.isSystemRole,
                                name: member.roleName,
                              },
                              locale,
                            )}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {member.status === "SUSPENDED" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                            <ShieldAlertIcon
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            {tr("Suspended", "Đã tạm ngưng")}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">
                            {tr("Active", "Đang hoạt động")}
                          </span>
                        )}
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
                              aria-label={tr(
                                `Edit details for ${member.name}`,
                                `Chỉnh sửa thông tin của ${member.name}`,
                              )}
                              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <PencilIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}

                          {canUpdate && !isSelf && canManageTarget ? (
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
                                  {tr("Suspend", "Tạm ngưng")}
                                </>
                              ) : (
                                <>
                                  <UserCheckIcon
                                    className="h-3.5 w-3.5 text-emerald-700"
                                    aria-hidden="true"
                                  />
                                  {tr("Activate", "Kích hoạt")}
                                </>
                              )}
                            </button>
                          ) : null}

                          {canRemove && !isSelf && canManageTarget ? (
                            <button
                              type="button"
                              onClick={() => setRemoveTarget(member)}
                              aria-label={tr(
                                `Remove ${member.name}`,
                                `Xóa ${member.name}`,
                              )}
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
              {tr("Edit Member Profile", "Chỉnh sửa hồ sơ thành viên")} —{" "}
              {editTarget?.name}
            </DialogTitle>
            <DialogClose
              aria-label={tr(
                "Close edit member dialog",
                "Đóng hộp thoại chỉnh sửa thành viên",
              )}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
            >
              <XIcon className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Job Title", "Chức danh")}
              </FieldLabel>
              <Input
                name="jobTitle"
                value={editTitle}
                onValueChange={setEditTitle}
                placeholder={tr("Account Executive", "Chuyên viên kinh doanh")}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Department", "Phòng ban")}
              </FieldLabel>
              <Input
                name="department"
                value={editDept}
                onValueChange={setEditDept}
                placeholder={tr(
                  "Sales, Operations, Finance…",
                  "Kinh doanh, Vận hành, Tài chính…",
                )}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {tr("Cancel", "Hủy")}
              </DialogClose>
              <Button
                type="submit"
                disabled={savingEdit}
                className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {savingEdit ? tr("Saving…", "Đang lưu…") : tr("Save", "Lưu")}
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
        members={allMembers}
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
        title={tr("Remove Organization Member?", "Xóa thành viên khỏi tổ chức?")}
        description={
          removeTarget
            ? tr(
                `Removing ${removeTarget.name} (${removeTarget.email}) revokes their access to this workspace immediately.`,
                `Xóa ${removeTarget.name} (${removeTarget.email}) sẽ thu hồi ngay quyền truy cập của họ vào không gian làm việc này.`,
              )
            : ""
        }
        confirmLabel={tr("Remove Member", "Xóa thành viên")}
        onConfirm={async () => {
          if (!removeTarget) return;
          await removeOrganizationMember(tenantSlug, removeTarget.id);
          toast.success(
            tr(
              `Removed ${removeTarget.name} from organization`,
              `Đã xóa ${removeTarget.name} khỏi tổ chức`,
            ),
          );
          setRemoveTarget(null);
          await Promise.all([load(), refreshWorkspace()]);
          onDataChanged();
        }}
      />
    </div>
  );
}

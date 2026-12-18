"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import { toast } from "@ui-sdk/react/toast";
import {
  CheckIcon,
  LockIcon,
  MinusIcon,
  SaveIcon,
  ShieldCheckIcon,
  ShieldPlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { PlanUpgradeNotice } from "@/components/crm/plan-upgrade-notice";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  deleteOrganizationRole,
  updateOrganizationRole,
} from "../organization.api";
import {
  getPermissionGroupLabel,
  getPermissionItemLabel,
  getSystemRoleDescription,
  getSystemRoleLabel,
} from "../organization.i18n";
import type { OrganizationRole, PermissionGroup } from "../organization.types";
import { CreateRoleDialog } from "./create-role-dialog";

interface RolesRbacPanelProps {
  roles: OrganizationRole[];
  catalog: PermissionGroup[];
  onRefresh: () => Promise<void>;
}

export function RolesRbacPanel({
  roles,
  catalog,
  onRefresh,
}: RolesRbacPanelProps) {
  const { tenantSlug, currentActor, can, hasFeature, refreshWorkspace } =
    useTenant();
  const { t, tr, locale } = useI18n();
  const canView = can("roles:read");
  const canManage = can("roles:manage");
  const customRolesEnabled = hasFeature("customRoles");
  const isOwner = currentActor?.baseRole === "OWNER";

  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    roles[0]?.id ?? "",
  );
  const [draftState, setDraftState] = useState<{
    roleId: string;
    permissions: string[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OrganizationRole | null>(
    null,
  );

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null,
    [roles, selectedRoleId],
  );

  const draftPermissions = useMemo(() => {
    if (!selectedRole) return [];
    if (draftState && draftState.roleId === selectedRole.id) {
      return draftState.permissions;
    }
    return selectedRole.permissions;
  }, [draftState, selectedRole]);

  const roleIsEditable = Boolean(
    selectedRole &&
      canManage &&
      customRolesEnabled &&
      !selectedRole.isSystem &&
      (isOwner || selectedRole.baseRole !== "ADMIN"),
  );

  const hasChanges = useMemo(() => {
    if (!selectedRole) return false;
    const orig = [...selectedRole.permissions].sort().join(",");
    const next = [...draftPermissions].sort().join(",");
    return orig !== next;
  }, [draftPermissions, selectedRole]);

  const crmGroups = useMemo(
    () => catalog.filter((g) => g.category === "crm"),
    [catalog],
  );
  const orgGroups = useMemo(
    () => catalog.filter((g) => g.category === "organization"),
    [catalog],
  );

  const updateGroupPermissions = (
    groupKeys: string[],
    nextGroupValues: string[],
  ) => {
    if (!selectedRole) return;
    const groupSet = new Set(groupKeys);
    const preserved = draftPermissions.filter((perm) => !groupSet.has(perm));
    setDraftState({
      roleId: selectedRole.id,
      permissions: [...preserved, ...nextGroupValues],
    });
  };

  const handleSave = async () => {
    if (!selectedRole || !roleIsEditable) return;
    setSaving(true);
    try {
      await updateOrganizationRole(tenantSlug, selectedRole.id, {
        permissions: draftPermissions,
      });
      setDraftState(null);
      const roleLabel = getSystemRoleLabel(selectedRole, locale);
      toast.success(
        tr(
          `Saved permissions for "${roleLabel}"`,
          `Đã lưu quyền cho vai trò "${roleLabel}"`,
        ),
      );
      await Promise.all([onRefresh(), refreshWorkspace()]);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr("Failed to save role permissions", "Không thể lưu phân quyền vai trò"),
      );
    } finally {
      setSaving(false);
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
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t("org.roles.title")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("org.roles.subtitle")}
            </p>
          </div>

          {canManage && customRolesEnabled ? (
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
            >
              <ShieldPlusIcon className="h-4 w-4" aria-hidden="true" />
              {t("org.roles.createRole")}
            </Button>
          ) : null}
        </div>

        {!customRolesEnabled ? (
          <div className="mt-4">
            <PlanUpgradeNotice
              compact
              title={tr(
                "Custom roles and permission editing",
                "Vai trò tùy chỉnh và chỉnh sửa phân quyền",
              )}
              description={tr(
                "Standard Owner, Admin, Member, and Viewer roles are included on your plan. Upgrade to Scale to create custom roles or edit permissions.",
                "Các vai trò chuẩn Chủ sở hữu, Quản trị viên, Thành viên và Người xem đã có sẵn trong gói của bạn. Nâng cấp lên gói Scale để tạo vai trò tùy chỉnh hoặc chỉnh sửa quyền.",
              )}
              requiredPlanName="Scale"
            />
          </div>
        ) : null}

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div
            role="list"
            aria-label={tr("Organization roles", "Vai trò trong tổ chức")}
            className="space-y-2 lg:col-span-4"
          >
            {roles.map((role) => {
              const isSelected = role.id === selectedRole?.id;
              const roleLabel = getSystemRoleLabel(role, locale);
              const roleDescription = role.isSystem
                ? getSystemRoleDescription(role.slug, role.description, locale)
                : role.description;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRoleId(role.id)}
                  aria-current={isSelected ? "true" : undefined}
                  className={
                    isSelected
                      ? "flex w-full flex-col gap-1 rounded-lg border-2 border-blue-700 bg-blue-50/60 p-3.5 text-left"
                      : "flex w-full flex-col gap-1 rounded-lg border border-slate-200 bg-white p-3.5 text-left hover:border-slate-300 hover:bg-slate-50"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <ShieldCheckIcon
                        className="h-4 w-4 text-blue-700"
                        aria-hidden="true"
                      />
                      {roleLabel}
                    </span>
                  </div>
                  {roleDescription ? (
                    <p className="line-clamp-2 text-xs text-slate-600">
                      {roleDescription}
                    </p>
                  ) : null}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
                    <span>
                      {role.isSystem
                        ? t("org.roles.systemBadge")
                        : t("org.roles.customBadge")}
                    </span>
                    <span>•</span>
                    <span>
                      {tr(
                        `${role.memberCount} ${role.memberCount === 1 ? "member" : "members"}`,
                        `${role.memberCount} thành viên`,
                      )}
                    </span>
                    <span>•</span>
                    <span>
                      {tr(
                        `${role.permissions.length} ${role.permissions.length === 1 ? "permission" : "permissions"}`,
                        `${role.permissions.length} quyền`,
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {selectedRole ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {getSystemRoleLabel(selectedRole, locale)}
                      </h3>
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                        {selectedRole.baseRole}
                      </span>
                    </div>
                    {selectedRole.description ? (
                      <p className="mt-1 text-xs text-slate-600">
                        {selectedRole.isSystem
                          ? getSystemRoleDescription(
                              selectedRole.slug,
                              selectedRole.description,
                              locale,
                            )
                          : selectedRole.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {!selectedRole.isSystem &&
                    canManage &&
                    customRolesEnabled &&
                    (isOwner || selectedRole.baseRole !== "ADMIN") ? (
                      <Button
                        type="button"
                        onClick={() => setDeleteTarget(selectedRole)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {tr("Delete Role", "Xóa vai trò")}
                      </Button>
                    ) : null}

                    {roleIsEditable ? (
                      <Button
                        type="button"
                        disabled={!hasChanges || saving}
                        onClick={() => void handleSave()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        <SaveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {saving
                          ? tr("Saving…", "Đang lưu…")
                          : t("org.roles.savePermissions")}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                        <LockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {tr("Read-only", "Chỉ đọc")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-5">
                  <PermissionSection
                    title={tr("CRM Module Permissions", "Quyền phân hệ CRM")}
                    groups={crmGroups}
                    selectedPermissions={draftPermissions}
                    disabled={!roleIsEditable}
                    onGroupChange={updateGroupPermissions}
                  />
                  <PermissionSection
                    title={tr("Organization Permissions", "Quyền tổ chức")}
                    groups={orgGroups}
                    selectedPermissions={draftPermissions}
                    disabled={!roleIsEditable}
                    onGroupChange={updateGroupPermissions}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        existingRoles={roles}
        onCreated={(created) => {
          setSelectedRoleId(created.id);
          void onRefresh();
        }}
      />

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={tr("Delete Custom Role?", "Xóa vai trò tùy chỉnh?")}
        description={
          deleteTarget
            ? tr(
                `Delete custom role "${deleteTarget.name}"? Only roles with zero assigned members can be removed.`,
                `Xóa vai trò tùy chỉnh "${deleteTarget.name}"? Chỉ những vai trò chưa gán cho thành viên nào mới có thể xóa.`,
              )
            : ""
        }
        confirmLabel={tr("Delete Role", "Xóa vai trò")}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteOrganizationRole(tenantSlug, deleteTarget.id);
          toast.success(
            tr(
              `Deleted role "${deleteTarget.name}"`,
              `Đã xóa vai trò "${deleteTarget.name}"`,
            ),
          );
          setDeleteTarget(null);
          await onRefresh();
        }}
      />
    </div>
  );
}

interface PermissionSectionProps {
  title: string;
  groups: PermissionGroup[];
  selectedPermissions: string[];
  disabled: boolean;
  onGroupChange: (groupKeys: string[], nextGroupValues: string[]) => void;
}

function PermissionSection({
  title,
  groups,
  selectedPermissions,
  disabled,
  onGroupChange,
}: PermissionSectionProps) {
  const { tr, locale } = useI18n();
  const selectedSet = new Set(selectedPermissions);

  return (
    <div className="space-y-2.5">
      <h4 className="text-xs font-semibold text-slate-500">
        {title}
      </h4>
      <div className="space-y-2">
        {groups.map((group) => {
          const allKeys = group.permissions.map((p) => p.key);
          const groupValue = allKeys.filter((key) => selectedSet.has(key));
          const groupLabel = getPermissionGroupLabel(
            group.key,
            group.label,
            locale,
          );

          return (
            <div
              key={group.key}
              className="rounded-lg border border-slate-200 bg-white p-3.5"
            >
              <CheckboxGroup
                aria-label={tr(
                  `${groupLabel} permissions`,
                  `Quyền ${groupLabel}`,
                )}
                value={groupValue}
                allValues={allKeys}
                disabled={disabled}
                onValueChange={(next) => onGroupChange(allKeys, next)}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900">
                    <Checkbox
                      parent
                      className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-indeterminate:border-blue-700 data-indeterminate:bg-blue-700 data-disabled:opacity-60"
                    >
                      <CheckboxIndicator className="text-white">
                        {(state) =>
                          state.indeterminate ? (
                            <MinusIcon className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <CheckIcon className="h-3 w-3" aria-hidden="true" />
                          )
                        }
                      </CheckboxIndicator>
                    </Checkbox>
                    <span>{groupLabel}</span>
                  </label>
                  <span className="text-xs text-slate-500">
                    {groupValue.length} / {allKeys.length}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2">
                  {group.permissions.map((perm) => (
                    <label
                      key={perm.key}
                      className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700"
                    >
                      <Checkbox
                        value={perm.key}
                        className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-disabled:opacity-60"
                      >
                        <CheckboxIndicator className="text-white">
                          <CheckIcon className="h-3 w-3" aria-hidden="true" />
                        </CheckboxIndicator>
                      </Checkbox>
                      <span>
                        {getPermissionItemLabel(perm.key, perm.label, locale)}
                      </span>
                    </label>
                  ))}
                </div>
              </CheckboxGroup>
            </div>
          );
        })}
      </div>
    </div>
  );
}

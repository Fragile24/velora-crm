"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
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
import { Textarea } from "@ui-sdk/react/textarea";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, ShieldPlusIcon, XIcon } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { createOrganizationRole } from "../organization.api";
import type { OrganizationRole } from "../organization.types";

const SYSTEM_ROLE_VI: Record<string, string> = {
  owner: "Chủ sở hữu",
  admin: "Quản trị viên",
  member: "Thành viên",
  viewer: "Người xem",
};

interface CreateRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingRoles: OrganizationRole[];
  onCreated: (role: OrganizationRole) => void;
}

export function CreateRoleDialog({
  open,
  onOpenChange,
  existingRoles,
  onCreated,
}: CreateRoleDialogProps) {
  const { tenantSlug, currentActor } = useTenant();
  const { tr, locale } = useI18n();
  const isOwner = currentActor?.baseRole === "OWNER";

  const baseRoleOptions = useMemo(
    () => [
      ...(isOwner
        ? [{ value: "ADMIN", label: tr("Admin Tier", "Cấp Quản trị viên") }]
        : []),
      { value: "MEMBER", label: tr("Member Tier", "Cấp Thành viên") },
      { value: "VIEWER", label: tr("Viewer Tier", "Cấp Người xem") },
    ],
    [isOwner, tr],
  );

  const templateOptions = useMemo(
    () => [
      {
        value: "__blank__",
        label: tr(
          "Start empty (select permissions manually)",
          "Bắt đầu trống (chọn quyền thủ công)",
        ),
      },
      ...existingRoles.map((r) => {
        const displayName =
          r.isSystem && locale === "vi"
            ? (SYSTEM_ROLE_VI[r.slug] ?? r.name)
            : r.name;
        return {
          value: r.id,
          label: tr(
            `Clone permissions from ${displayName}`,
            `Sao chép quyền từ ${displayName}`,
          ),
        };
      }),
    ],
    [existingRoles, locale, tr],
  );

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [baseRole, setBaseRole] = useState<"ADMIN" | "MEMBER" | "VIEWER">(
    "MEMBER",
  );
  const [templateId, setTemplateId] = useState(
    existingRoles.find((r) => r.slug === "member")?.id ?? "__blank__",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const template = existingRoles.find((r) => r.id === templateId);
      const created = await createOrganizationRole(tenantSlug, {
        name: name.trim(),
        description: description.trim() || null,
        baseRole,
        permissions: template ? template.permissions : [],
      });
      toast.success(
        tr(
          `Created custom role "${created.name}"`,
          `Đã tạo vai trò tùy chỉnh "${created.name}"`,
        ),
      );
      setName("");
      setDescription("");
      onOpenChange(false);
      onCreated(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to create role", "Không thể tạo vai trò"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              {tr("Create Custom Role", "Tạo vai trò tùy chỉnh")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Define a custom role and choose its module permissions.",
                "Tạo vai trò tùy chỉnh và chọn quyền cho từng phân hệ.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close create role dialog",
              "Đóng hộp thoại tạo vai trò",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Role Name *", "Tên vai trò *")}
            </FieldLabel>
            <Input
              name="roleName"
              value={name}
              onValueChange={setName}
              placeholder={tr(
                "e.g. Regional Sales Lead, Marketing Analyst",
                "Ví dụ: Trưởng nhóm kinh doanh khu vực, Chuyên viên tiếp thị",
              )}
              required
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Description", "Mô tả")}
            </FieldLabel>
            <Textarea
              name="roleDescription"
              value={description}
              onValueChange={setDescription}
              rows={2}
              placeholder={tr(
                "Briefly describe what members with this role can manage…",
                "Mô tả ngắn gọn phạm vi quản lý của vai trò này…",
              )}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Base Security Tier", "Cấp bảo mật cơ sở")}
            </FieldLabel>
            <Select
              items={baseRoleOptions}
              value={baseRole}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  setBaseRole(next as "ADMIN" | "MEMBER" | "VIEWER");
                }
              }}
            >
              <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {baseRoleOptions.map((item) => (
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
          </Field>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Starting Permissions", "Quyền khởi tạo")}
            </FieldLabel>
            <Select
              items={templateOptions}
              value={templateId}
              onValueChange={(next) => {
                if (typeof next === "string" && next) setTemplateId(next);
              }}
            >
              <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                <SelectValue />
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {templateOptions.map((item) => (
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
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {tr("Cancel", "Hủy")}
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <ShieldPlusIcon className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? tr("Creating…", "Đang tạo…")
                : tr("Create Role", "Tạo vai trò")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

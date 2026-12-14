"use client";

import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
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
import { Textarea } from "@ui-sdk/react/textarea";
import { CheckIcon, GlobeIcon, LockIcon, UsersIcon, XIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OrganizationRole } from "@/features/organization/organization.types";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import type {
  AnalyticsDashboardSummary,
  CreateDashboardPayload,
  DashboardVisibility,
} from "../analytics.types";

interface CreateDashboardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: AnalyticsDashboardSummary | null;
  roles: OrganizationRole[];
  onSubmit: (payload: CreateDashboardPayload) => Promise<void>;
}

const VISIBILITY_OPTIONS: readonly {
  value: DashboardVisibility;
  labelEn: string;
  labelVi: string;
  descriptionEn: string;
  descriptionVi: string;
  icon: typeof GlobeIcon;
}[] = [
  {
    value: "ALL_USERS",
    labelEn: "All Users",
    labelVi: "Tất cả người dùng",
    descriptionEn: "Visible to everyone in this workspace.",
    descriptionVi: "Hiển thị với mọi thành viên trong không gian làm việc này.",
    icon: GlobeIcon,
  },
  {
    value: "ONLY_ME",
    labelEn: "Only Me",
    labelVi: "Chỉ mình tôi",
    descriptionEn: "Private to you (admins/owners retain audit visibility).",
    descriptionVi: "Riêng tư với bạn (quản trị viên/chủ sở hữu vẫn có quyền xem kiểm tra).",
    icon: LockIcon,
  },
  {
    value: "CUSTOM",
    labelEn: "Selected Roles",
    labelVi: "Vai trò được chọn",
    descriptionEn: "Share with specific roles.",
    descriptionVi: "Chia sẻ với các vai trò cụ thể.",
    icon: UsersIcon,
  },
];

export function CreateDashboardDialog({
  open,
  onOpenChange,
  editing,
  roles,
  onSubmit,
}: CreateDashboardDialogProps) {
  const { tr } = useI18n();
  const { hasFeature } = useTenant();
  const roleVisibilityEnabled = hasFeature("dashboardRoleVisibility");
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [visibility, setVisibility] = useState<DashboardVisibility>(
    editing?.visibility ?? "ALL_USERS",
  );
  const [allowedRoleIds, setAllowedRoleIds] = useState<string[]>(
    editing?.allowedRoleIds ?? [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleRole = (roleId: string, checked: boolean) => {
    setAllowedRoleIds((prev) =>
      checked
        ? Array.from(new Set([...prev, roleId]))
        : prev.filter((id) => id !== roleId),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        ...(editing?.isSystem
          ? {}
          : {
              visibility,
              allowedRoleIds: visibility === "CUSTOM" ? allowedRoleIds : [],
            }),
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to save dashboard", "Không thể lưu bảng điều khiển"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 z-40 bg-slate-900/45" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(94vw,540px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              {editing
                ? tr("Dashboard Settings", "Cài đặt bảng điều khiển")
                : tr("Create Dashboard", "Tạo bảng điều khiển")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-500">
              {editing
                ? tr(
                    "Update the dashboard name, description, and sharing visibility.",
                    "Cập nhật tên, mô tả và quyền chia sẻ bảng điều khiển.",
                  )
                : tr(
                    "Assemble KPIs, charts, funnels, targets, and cohorts in a custom dashboard.",
                    "Kết hợp KPI, biểu đồ, phễu, mục tiêu và phân tích nhóm trong bảng điều khiển tùy chỉnh.",
                  )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr("Close dialog", "Đóng hộp thoại")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <Field name="name">
            <FieldLabel className="text-sm font-medium text-slate-700">
              {tr("Dashboard Name", "Tên bảng điều khiển")}{" "}
              <span className="text-red-600">*</span>
            </FieldLabel>
            <Input
              required
              value={name}
              onValueChange={setName}
              placeholder={tr("Q4 Executive Revenue", "Doanh thu điều hành Q4")}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
            />
          </Field>

          <Field name="description">
            <FieldLabel className="text-sm font-medium text-slate-700">
              {tr("Description", "Mô tả")}
            </FieldLabel>
            <Textarea
              rows={3}
              value={description}
              onValueChange={setDescription}
              placeholder={tr(
                "Track quarterly quota attainment, stage velocity, and rep leaderboard…",
                "Theo dõi tiến độ chỉ tiêu quý, tốc độ qua giai đoạn và bảng xếp hạng nhân viên…",
              )}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900"
            />
          </Field>

          {!editing?.isSystem ? (
            <fieldset className="space-y-2.5">
              <legend className="text-sm font-medium text-slate-700">
                {tr("Visibility & Sharing", "Hiển thị & Chia sẻ")}
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {VISIBILITY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = visibility === opt.value;
                  const locked = opt.value === "CUSTOM" && !roleVisibilityEnabled;
                  return (
                    <label
                      key={opt.value}
                      className={`analytics-choice-card flex flex-col gap-1.5 rounded-lg p-3 ${
                        locked ? "cursor-not-allowed opacity-55" : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="radio"
                        name="visibility"
                        value={opt.value}
                        disabled={locked}
                        checked={selected}
                        onChange={() => {
                          if (!locked) setVisibility(opt.value);
                        }}
                        className="visually-hidden"
                      />
                      <span className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900">
                        <span className="flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {tr(opt.labelEn, opt.labelVi)}
                        </span>
                        {selected ? (
                          <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                      </span>
                      <span className="text-[11px] leading-snug text-slate-500">
                        {locked
                          ? tr(
                              "Share with specific roles (Scale plan).",
                              "Chia sẻ với các vai trò cụ thể (gói Scale).",
                            )
                          : tr(opt.descriptionEn, opt.descriptionVi)}
                      </span>
                    </label>
                  );
                })}
              </div>

              {visibility === "CUSTOM" ? (
                <div className="space-y-2 rounded-lg bg-slate-50 p-3.5">
                  <p className="text-xs font-medium text-slate-700">
                    {tr("Choose roles with access", "Chọn vai trò được phép truy cập")}
                  </p>
                  {roles.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {tr(
                        "No roles loaded. Save to grant creator & admin access.",
                        "Chưa tải được danh sách vai trò. Lưu để cấp quyền cho người tạo và quản trị viên.",
                      )}
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {roles.map((role) => {
                        const checked = allowedRoleIds.includes(role.id);
                        return (
                          <label
                            key={role.id}
                            className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(next) =>
                                toggleRole(role.id, next === true)
                              }
                              className="flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white data-checked:border-blue-700 data-checked:bg-blue-700 data-checked:text-white"
                            >
                              <CheckboxIndicator>
                                <CheckIcon
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </CheckboxIndicator>
                            </Checkbox>
                            <span>{role.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </fieldset>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <DialogClose
              type="button"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {tr("Cancel", "Hủy")}
            </DialogClose>
            <Button
              type="submit"
              disabled={submitting || !name.trim()}
              className="inline-flex h-10 items-center rounded-lg bg-blue-700 px-5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting
                ? tr("Saving…", "Đang lưu…")
                : editing
                  ? tr("Save Changes", "Lưu thay đổi")
                  : tr("Create Dashboard", "Tạo bảng điều khiển")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

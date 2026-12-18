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
import { toast } from "@ui-sdk/react/toast";
import {
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  UserPlusIcon,
  XIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { LocaleCode } from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import { createOrganizationMemberAccount } from "../organization.api";
import type {
  MemberRole,
  OrganizationRole,
} from "../organization.types";

const SYSTEM_ROLE_VI: Record<string, string> = {
  owner: "Chủ sở hữu",
  admin: "Quản trị viên",
  member: "Thành viên",
  viewer: "Người xem",
};

function getRoleOptionLabel(role: OrganizationRole, locale: LocaleCode): string {
  if (role.isSystem) {
    if (locale === "vi") {
      return SYSTEM_ROLE_VI[role.slug] ?? role.name;
    }
    return role.name;
  }
  return locale === "vi" ? `${role.name} (Tùy chỉnh)` : `${role.name} (Custom)`;
}

function generatePassword(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  let value = "Velora1!";
  for (const byte of bytes) {
    value += alphabet[byte % alphabet.length];
  }
  return value;
}

export function CreateMemberAccountDialog({
  open,
  onOpenChange,
  roles,
  currentActorBaseRole,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: OrganizationRole[];
  currentActorBaseRole?: string;
  onSuccess: () => void | Promise<void>;
}) {
  const { tenantSlug } = useTenant();
  const { tr, locale } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    name: string;
    email: string;
    password: string;
    accountCreated: boolean;
  } | null>(null);

  const assignableRoles = roles.filter(
    (role) =>
      currentActorBaseRole === "OWNER" || role.baseRole !== "OWNER",
  );
  const defaultRoleId =
    roles.find((role) => role.slug === "member")?.id ??
    assignableRoles[0]?.id ??
    "";
  const selectedRoleId = roleId || defaultRoleId;

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setRoleId("");
    setJobTitle("");
    setDepartment("");
    setSubmitting(false);
    setError(null);
    setCreated(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const member = await createOrganizationMemberAccount(tenantSlug, {
        name: name.trim(),
        email: email.trim(),
        password,
        organizationRoleId: selectedRoleId || null,
        role: (assignableRoles.find((role) => role.id === selectedRoleId)
          ?.baseRole ?? "MEMBER") as MemberRole,
        jobTitle: jobTitle.trim() || null,
        department: department.trim() || null,
      });

      setCreated({
        name: member.name,
        email: member.email,
        password,
        accountCreated: member.accountCreated,
      });
      toast.success(
        member.accountCreated
          ? tr(
              `Account created for ${member.name}`,
              `Đã tạo tài khoản cho ${member.name}`,
            )
          : tr(
              `${member.name} was added to the workspace`,
              `Đã thêm ${member.name} vào không gian làm việc`,
            ),
      );
      await onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Could not create the account", "Không thể tạo tài khoản"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = async () => {
    if (!created) return;
    const text = created.accountCreated
      ? `Email: ${created.email}\n${tr("Password", "Mật khẩu")}: ${created.password}`
      : `Email: ${created.email}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(
        tr("Credentials copied", "Đã sao chép thông tin đăng nhập"),
      );
    } catch {
      toast.error(
        tr(
          "Could not copy to the clipboard",
          "Không thể sao chép vào bộ nhớ tạm",
        ),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <UserPlusIcon className="h-4 w-4" aria-hidden="true" />
              {created
                ? tr("Account ready", "Tài khoản đã sẵn sàng")
                : tr("Create member account", "Tạo tài khoản thành viên")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-600">
              {created
                ? tr(
                    "Share these sign-in details with the new team member.",
                    "Chia sẻ thông tin đăng nhập này cho thành viên mới.",
                  )
                : tr(
                    "Create a ready-to-use account with email and password. If this email already belongs to a Velora user, send an organization invitation instead.",
                    "Tạo tài khoản dùng ngay với email và mật khẩu. Nếu email này đã thuộc về một người dùng Velora, hãy gửi lời mời tham gia tổ chức thay vì tạo tài khoản mới.",
                  )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close create account dialog",
              "Đóng hộp thoại tạo tài khoản",
            )}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        {created ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2Icon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {created.accountCreated
                  ? tr(
                      `${created.name} can sign in now with the credentials below.`,
                      `${created.name} có thể đăng nhập ngay bằng thông tin bên dưới.`,
                    )
                  : tr(
                      `${created.name} already had a Velora account and was added to this workspace. Their existing password was not changed.`,
                      `${created.name} đã có tài khoản Velora và đã được thêm vào không gian làm việc này. Mật khẩu hiện tại của họ không thay đổi.`,
                    )}
              </span>
            </div>

            <dl className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {created.email}
                </dd>
              </div>
              {created.accountCreated ? (
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    {tr("Password", "Mật khẩu")}
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-slate-900">
                    {created.password}
                  </dd>
                </div>
              ) : null}
            </dl>

            <p className="text-xs leading-5 text-slate-500">
              {tr(
                "When they sign in with Google or Microsoft using this email, the account is matched automatically through OAuth.",
                "Khi họ đăng nhập bằng Google hoặc Microsoft với email này, tài khoản sẽ tự động khớp qua OAuth.",
              )}
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                onClick={copyCredentials}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <CopyIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {created.accountCreated
                    ? tr("Copy credentials", "Sao chép thông tin")
                    : tr("Copy email", "Sao chép email")}
                </span>
              </Button>
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
              >
                {tr("Done", "Xong")}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  {tr("Full name", "Họ và tên")}{" "}
                  <span className="text-red-600">*</span>
                </FieldLabel>
                <Input
                  value={name}
                  onValueChange={setName}
                  autoComplete="name"
                  placeholder={tr("Elena Vance", "Nguyễn Minh Anh")}
                  required
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  {tr("Email address", "Địa chỉ email")}{" "}
                  <span className="text-red-600">*</span>
                </FieldLabel>
                <Input
                  type="email"
                  value={email}
                  onValueChange={setEmail}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={tr("elena@company.com", "minhanh@congty.com")}
                  required
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {tr("Password", "Mật khẩu")}{" "}
                <span className="text-red-600">*</span>
              </FieldLabel>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onValueChange={setPassword}
                    autoComplete="new-password"
                    placeholder={tr(
                      "At least 8 characters with a letter and number",
                      "Ít nhất 8 ký tự, gồm chữ cái và số",
                    )}
                    required
                    disabled={submitting}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword
                        ? tr("Hide password", "Ẩn mật khẩu")
                        : tr("Show password", "Hiện mật khẩu")
                    }
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generatePassword());
                    setShowPassword(true);
                  }}
                  disabled={submitting}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <KeyRoundIcon className="h-4 w-4" aria-hidden="true" />
                  <span>{tr("Generate", "Tạo ngẫu nhiên")}</span>
                </button>
              </div>
            </Field>

            <Field>
              <FieldLabel className="text-sm font-medium text-slate-700">
                {tr("Role", "Vai trò")}
              </FieldLabel>
              <Select
                items={assignableRoles.map((role) => ({
                  value: role.id,
                  label: getRoleOptionLabel(role, locale),
                }))}
                value={selectedRoleId || "__none__"}
                onValueChange={(next) => {
                  if (typeof next === "string" && next !== "__none__") {
                    setRoleId(next);
                  }
                }}
              >
                <SelectTrigger className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                </SelectTrigger>
                <SelectContent className="max-h-64 min-w-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {assignableRoles.map((role) => (
                    <SelectItem
                      key={role.id}
                      value={role.id}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {getRoleOptionLabel(role, locale)}
                      <SelectItemIndicator>
                        <CheckIcon
                          className="h-4 w-4 text-blue-700"
                          aria-hidden="true"
                        />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  {tr("Job title", "Chức danh")}
                </FieldLabel>
                <Input
                  value={jobTitle}
                  onValueChange={setJobTitle}
                  placeholder={tr("Account Executive", "Chuyên viên kinh doanh")}
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-700">
                  {tr("Department", "Phòng ban")}
                </FieldLabel>
                <Input
                  value={department}
                  onValueChange={setDepartment}
                  placeholder={tr("Sales", "Kinh doanh")}
                  disabled={submitting}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </Field>
            </div>

            <p className="text-xs leading-5 text-slate-500">
              {tr(
                "Existing Velora accounts cannot be attached here. Send an organization invitation so they can join with their own password.",
                "Không thể thêm tài khoản Velora hiện có tại đây. Hãy gửi lời mời tham gia tổ chức để họ tự đăng nhập bằng mật khẩu của mình.",
              )}
            </p>

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {tr("Cancel", "Hủy")}
              </DialogClose>
              <Button
                type="submit"
                disabled={
                  submitting || !name.trim() || !email.trim() || !password
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <UserPlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? tr("Creating…", "Đang tạo…")
                    : tr("Create account", "Tạo tài khoản")}
                </span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

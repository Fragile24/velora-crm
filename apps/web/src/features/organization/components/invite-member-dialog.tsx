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
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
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
import { CheckIcon, ChevronDownIcon, MailPlusIcon, XIcon } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  bulkCreateOrganizationInvitations,
  createOrganizationInvitation,
} from "../organization.api";
import type { OrganizationRole } from "../organization.types";

const SYSTEM_ROLE_VI: Record<string, string> = {
  owner: "Chủ sở hữu",
  admin: "Quản trị viên",
  member: "Thành viên",
  viewer: "Người xem",
};

interface InviteMemberDialogProps {
  open: boolean;
  mode: "single" | "bulk";
  roles: OrganizationRole[];
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function InviteMemberDialog({
  open,
  mode,
  roles,
  onOpenChange,
  onSuccess,
}: InviteMemberDialogProps) {
  const { tenantSlug, currentActor } = useTenant();
  const { tr, locale } = useI18n();
  const isOwner = currentActor?.baseRole === "OWNER";
  const assignableRoles = roles.filter(
    (role) => isOwner || role.baseRole !== "OWNER",
  );
  const defaultRoleId =
    assignableRoles.find((r) => r.slug === "member")?.id ??
    assignableRoles[0]?.id ??
    "";

  const [email, setEmail] = useState("");
  const [bulkEmails, setBulkEmails] = useState("");
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveRoleId = assignableRoles.some((r) => r.id === roleId)
    ? roleId
    : defaultRoleId;

  const expiryOptions = useMemo(
    () => [
      { value: "1", label: tr("24 hours", "24 giờ") },
      { value: "3", label: tr("3 days", "3 ngày") },
      { value: "7", label: tr("7 days (default)", "7 ngày (mặc định)") },
      { value: "14", label: tr("14 days", "14 ngày") },
      { value: "30", label: tr("30 days", "30 ngày") },
    ],
    [tr],
  );

  const roleItems = assignableRoles.map((role) => ({
    value: role.id,
    label: role.isSystem
      ? locale === "vi"
        ? (SYSTEM_ROLE_VI[role.slug] ?? role.name)
        : role.name
      : `${role.name} (${tr("Custom", "Tùy chỉnh")})`,
  }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const selectedRole = assignableRoles.find(
        (r) => r.id === effectiveRoleId,
      );
      const basePayload = {
        role: selectedRole?.baseRole ?? ("MEMBER" as const),
        organizationRoleId: selectedRole?.id ?? null,
        expiresInDays: Number(expiresInDays),
        message: message.trim() || null,
      };

      if (mode === "single") {
        const created = await createOrganizationInvitation(tenantSlug, {
          ...basePayload,
          email: email.trim(),
        });
        if (created.emailSent === false) {
          toast.info(
            tr(
              `Invitation created for ${created.email}, but the email could not be sent. Copy the invite link from the list below.`,
              `Đã tạo lời mời cho ${created.email} nhưng chưa gửi được email. Hãy sao chép liên kết trong danh sách bên dưới.`,
            ),
          );
        } else {
          toast.success(
            tr(
              `Invitation created for ${created.email}`,
              `Đã tạo lời mời cho ${created.email}`,
            ),
          );
        }
        setEmail("");
      } else {
        const emails = bulkEmails
          .split(/[\n,;]+/)
          .map((item) => item.trim())
          .filter(Boolean);
        const result = await bulkCreateOrganizationInvitations(tenantSlug, {
          ...basePayload,
          emails,
        });
        if (result.created.length > 0) {
          const emailFailedCount = result.created.filter(
            (invite) => invite.emailSent === false,
          ).length;
          if (emailFailedCount > 0) {
            toast.info(
              tr(
                `Created ${result.created.length} invitation(s), but ${emailFailedCount} email(s) could not be sent. Copy those invite links from the list.`,
                `Đã tạo ${result.created.length} lời mời nhưng không gửi được ${emailFailedCount} email. Hãy sao chép liên kết của các lời mời đó trong danh sách.`,
              ),
            );
          } else {
            toast.success(
              result.skipped.length > 0
                ? tr(
                    `Sent ${result.created.length} invitation(s), skipped ${result.skipped.length}`,
                    `Đã gửi ${result.created.length} lời mời, bỏ qua ${result.skipped.length}`,
                  )
                : tr(
                    `Sent ${result.created.length} invitation(s)`,
                    `Đã gửi ${result.created.length} lời mời`,
                  ),
            );
          }
        }
        if (result.skipped.length > 0 && result.created.length === 0) {
          setError(
            result.skipped.map((s) => `${s.email}: ${s.reason}`).join(" • "),
          );
          setSubmitting(false);
          return;
        }
        setBulkEmails("");
      }

      setMessage("");
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to send invitation", "Không thể gửi lời mời"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              {mode === "single"
                ? tr("Invite a Team Member", "Mời thành viên")
                : tr("Bulk Invite Members", "Mời nhiều thành viên")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {mode === "single"
                ? tr(
                    "Generate an expiring join link with a pre-assigned role.",
                    "Tạo liên kết tham gia có thời hạn kèm vai trò được gán sẵn.",
                  )
                : tr(
                    "Paste multiple email addresses separated by commas or new lines (up to 50).",
                    "Dán nhiều địa chỉ email cách nhau bằng dấu phẩy hoặc xuống dòng (tối đa 50).",
                  )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr("Close invite dialog", "Đóng hộp thoại mời thành viên")}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "single" ? (
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Work Email *", "Email công việc *")}
              </FieldLabel>
              <Input
                name="inviteEmail"
                type="email"
                value={email}
                onValueChange={setEmail}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={tr("teammate@company.com", "dongnghiep@congty.com")}
                required
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </Field>
          ) : (
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Email Addresses *", "Danh sách địa chỉ email *")}
              </FieldLabel>
              <Textarea
                name="bulkEmails"
                value={bulkEmails}
                onValueChange={setBulkEmails}
                rows={4}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={tr(
                  "alice@company.com\nbob@company.com, carol@company.com",
                  "anh@congty.com\nminh@congty.com, linh@congty.com",
                )}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
              />
              <FieldDescription className="text-xs text-slate-500">
                {tr(
                  "Existing members and duplicate pending invites will be skipped automatically.",
                  "Thành viên hiện có và lời mời đang chờ bị trùng sẽ tự động được bỏ qua.",
                )}
              </FieldDescription>
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("Assigned Role", "Vai trò được gán")}
              </FieldLabel>
              <Select
                items={roleItems}
                value={effectiveRoleId}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setRoleId(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {roleItems.map((item) => (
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
                {tr("Link Expiration", "Thời hạn liên kết")}
              </FieldLabel>
              <Select
                items={expiryOptions}
                value={expiresInDays}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setExpiresInDays(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {expiryOptions.map((item) => (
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
          </div>

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr(
                "Welcome Message (Optional)",
                "Lời nhắn chào mừng (Tùy chọn)",
              )}
            </FieldLabel>
            <Textarea
              name="welcomeMessage"
              value={message}
              onValueChange={setMessage}
              rows={2}
              placeholder={tr(
                "Welcome to our CRM workspace! Join to collaborate on accounts and deals.",
                "Chào mừng đến với không gian làm việc CRM! Hãy tham gia để cộng tác quản lý tổ chức và cơ hội.",
              )}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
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
              <MailPlusIcon className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? tr("Sending…", "Đang gửi…")
                : mode === "single"
                  ? tr("Send Invitation", "Gửi lời mời")
                  : tr("Send Bulk Invites", "Gửi lời mời hàng loạt")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

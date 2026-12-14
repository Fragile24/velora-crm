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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, CrownIcon, XIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { transferOrganizationOwnership } from "../organization.api";
import type { OrganizationMember } from "../organization.types";

const SYSTEM_ROLE_VI: Record<string, string> = {
  owner: "Chủ sở hữu",
  admin: "Quản trị viên",
  member: "Thành viên",
  viewer: "Người xem",
};

interface TransferOwnershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: OrganizationMember[];
  onSuccess: () => void;
}

export function TransferOwnershipDialog({
  open,
  onOpenChange,
  members,
  onSuccess,
}: TransferOwnershipDialogProps) {
  const { tenantSlug, currentActor, refreshWorkspace } = useTenant();
  const { tr, locale } = useI18n();
  const candidates = members.filter(
    (m) => m.status === "ACTIVE" && m.id !== currentActor?.memberId,
  );
  const [targetId, setTargetId] = useState(candidates[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedId = candidates.some((c) => c.id === targetId)
    ? targetId
    : (candidates[0]?.id ?? "");

  const items = candidates.map((m) => {
    const roleLabel =
      m.isSystemRole && locale === "vi"
        ? (SYSTEM_ROLE_VI[m.roleSlug] ?? m.roleName)
        : m.roleName;
    return {
      value: m.id,
      label: `${m.name} (${m.email}) — ${roleLabel}`,
    };
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedId) return;
    setError(null);
    setSubmitting(true);
    try {
      const nextOwner = await transferOrganizationOwnership(
        tenantSlug,
        selectedId,
      );
      toast.success(
        tr(
          `Transferred ownership to ${nextOwner.name}`,
          `Đã chuyển quyền sở hữu cho ${nextOwner.name}`,
        ),
      );
      await refreshWorkspace();
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr("Failed to transfer ownership", "Không thể chuyển quyền sở hữu"),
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
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <CrownIcon className="h-4 w-4 text-amber-600" aria-hidden="true" />
              {tr("Transfer Organization Ownership", "Chuyển quyền sở hữu tổ chức")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Promote another active member to Owner. Your own role will automatically change to Admin.",
                "Chuyển quyền Chủ sở hữu cho một thành viên đang hoạt động khác. Vai trò của bạn sẽ tự động đổi thành Quản trị viên.",
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close transfer ownership dialog",
              "Đóng hộp thoại chuyển quyền sở hữu",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {items.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              {tr(
                "Invite and activate at least one other member before transferring ownership.",
                "Hãy mời và kích hoạt ít nhất một thành viên khác trước khi chuyển quyền sở hữu.",
              )}
            </p>
          ) : (
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                {tr("New Organization Owner", "Chủ sở hữu tổ chức mới")}
              </FieldLabel>
              <Select
                items={items}
                value={selectedId}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setTargetId(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {items.map((item) => (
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
          )}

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
              disabled={submitting || items.length === 0}
              className="inline-flex h-9 items-center rounded-md bg-amber-600 px-4 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting
                ? tr("Transferring…", "Đang chuyển…")
                : tr("Transfer Ownership", "Chuyển quyền sở hữu")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

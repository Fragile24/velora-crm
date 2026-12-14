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
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import { massUpdateAccounts } from "../accounts.api";
import {
  getAccountTypeOptions,
  getIndustryOptions,
  INDUSTRY_OPTIONS,
} from "../accounts.constants";
import type {
  BulkAccountTarget,
  MassUpdateField,
} from "../accounts.types";

interface MassUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkAccountTarget;
  targetCount: number;
  tenantSlug: string;
  members: TenantMember[];
  onSuccess: () => void;
}

export function MassUpdateDialog({
  open,
  onOpenChange,
  target,
  targetCount,
  tenantSlug,
  members,
  onSuccess,
}: MassUpdateDialogProps) {
  const { tr, locale } = useI18n();
  const [field, setField] = useState<MassUpdateField>("type");
  const [value, setValue] = useState<string>("CUSTOMER");
  const [error, setError] = useState<string | null>(null);

  const fieldOptions = useMemo<{ value: MassUpdateField; label: string }[]>(
    () => [
      { value: "type", label: tr("Account Type", "Loại công ty") },
      { value: "ownerId", label: tr("Account Owner", "Người phụ trách") },
      { value: "industry", label: tr("Industry", "Ngành nghề") },
      { value: "country", label: tr("Country / Region", "Quốc gia / Khu vực") },
      { value: "city", label: tr("City", "Thành phố") },
      { value: "state", label: tr("State / Province", "Tỉnh / Bang") },
    ],
    [tr],
  );

  const handleFieldChange = (nextField: MassUpdateField) => {
    setField(nextField);
    setError(null);
    if (nextField === "type") setValue("CUSTOMER");
    else if (nextField === "ownerId") {
      setValue(members[0]?.userId ?? "__clear__");
    } else if (nextField === "industry") setValue(INDUSTRY_OPTIONS[0]);
    else setValue("");
  };

  const selectOptions = useMemo(() => {
    if (field === "type") return getAccountTypeOptions(locale);
    if (field === "ownerId") {
      return [
        { value: "__clear__", label: tr("Unassigned", "Chưa phân công") },
        ...members.map((member) => ({
          value: member.userId,
          label: member.name,
        })),
      ];
    }
    if (field === "industry") {
      return [
        { value: "__clear__", label: tr("Clear value", "Xóa giá trị") },
        ...getIndustryOptions(locale),
      ];
    }
    return null;
  }, [field, locale, members, tr]);

  const handleSubmit = async () => {
    setError(null);
    let parsedValue: string | null = value;
    if (value === "__clear__" || value.trim() === "") {
      parsedValue = null;
    }

    try {
      const result = await massUpdateAccounts(
        { ...target, field, value: parsedValue },
        tenantSlug,
      );
      toast.success(
        tr(
          `Updated ${result.updatedCount} ${
            result.updatedCount === 1 ? "account" : "accounts"
          }`,
          `Đã cập nhật ${result.updatedCount} công ty`,
        ),
      );
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : tr("Mass update failed", "Cập nhật hàng loạt thất bại"),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              {tr("Mass Update Accounts", "Cập nhật hàng loạt công ty")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {locale === "vi" ? (
                <>
                  Áp dụng cập nhật một trường cho{" "}
                  <strong className="font-semibold text-slate-900">
                    {targetCount} công ty đã chọn
                  </strong>
                  .
                </>
              ) : (
                <>
                  Apply a single field update to{" "}
                  <strong className="font-semibold text-slate-900">
                    {targetCount} selected{" "}
                    {targetCount === 1 ? "account" : "accounts"}
                  </strong>
                  .
                </>
              )}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={tr(
              "Close mass update dialog",
              "Đóng hộp thoại cập nhật hàng loạt",
            )}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="mt-5 space-y-4">
          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("Field to Update", "Trường cần cập nhật")}
            </FieldLabel>
            <Select
              items={fieldOptions}
              value={field}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  handleFieldChange(next as MassUpdateField);
                }
              }}
            >
              <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 min-w-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {fieldOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                  >
                    {option.label}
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

          <Field>
            <FieldLabel className="text-xs font-medium text-slate-700">
              {tr("New Value", "Giá trị mới")}
            </FieldLabel>
            {selectOptions ? (
              <Select
                items={selectOptions}
                value={value}
                onValueChange={(next) => {
                  if (typeof next === "string") setValue(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon
                    className="h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                </SelectTrigger>
                <SelectContent className="max-h-60 min-w-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {selectOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {option.label}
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
            ) : (
              <Input
                value={value}
                onValueChange={setValue}
                placeholder={tr(
                  "Enter new value (leave blank to clear)",
                  "Nhập giá trị mới (để trống để xóa)",
                )}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            )}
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
              onClick={handleSubmit}
              pendingAnnouncement={tr(
                "Updating selected accounts",
                "Đang cập nhật các công ty đã chọn",
              )}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              {tr(
                `Update ${targetCount} ${
                  targetCount === 1 ? "Account" : "Accounts"
                }`,
                `Cập nhật ${targetCount} công ty`,
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

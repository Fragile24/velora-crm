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
import { massUpdateLeads } from "../leads.api";
import {
  getLocalizedIndustryOptions,
  getLocalizedLeadRatingOptions,
  getLocalizedLeadSourceOptions,
  getLocalizedLeadStatusOptions,
  INDUSTRY_OPTIONS,
} from "../leads.constants";
import type { BulkLeadTarget, MassUpdateField } from "../leads.types";

interface MassUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkLeadTarget;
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
  const [field, setField] = useState<MassUpdateField>("leadStatus");
  const [value, setValue] = useState<string>("CONTACTED");
  const [error, setError] = useState<string | null>(null);

  const fieldOptions = useMemo<{ value: MassUpdateField; label: string }[]>(
    () => [
      { value: "leadStatus", label: tr("Lead Status", "Trạng thái") },
      { value: "leadSource", label: tr("Lead Source", "Nguồn") },
      { value: "rating", label: tr("Rating", "Xếp hạng") },
      { value: "ownerId", label: tr("Lead Owner", "Người phụ trách") },
      { value: "industry", label: tr("Industry", "Ngành nghề") },
      { value: "emailOptOut", label: tr("Email Opt Out", "Từ chối nhận email") },
      { value: "country", label: tr("Country / Region", "Quốc gia / Khu vực") },
      { value: "city", label: tr("City", "Thành phố") },
      { value: "state", label: tr("State / Province", "Tỉnh / Bang") },
    ],
    [tr],
  );

  const boolOptions = useMemo(
    () => [
      { value: "true", label: tr("Yes (Opt Out of Emails)", "Có (Từ chối nhận email)") },
      { value: "false", label: tr("No (Subscribed)", "Không (Đăng ký nhận email)") },
    ],
    [tr],
  );

  const handleFieldChange = (nextField: MassUpdateField) => {
    setField(nextField);
    setError(null);
    if (nextField === "leadStatus") setValue("CONTACTED");
    else if (nextField === "leadSource") setValue("WEBSITE");
    else if (nextField === "rating") setValue("WARM");
    else if (nextField === "emailOptOut") setValue("true");
    else if (nextField === "ownerId") setValue(members[0]?.userId ?? "__clear__");
    else if (nextField === "industry") setValue(INDUSTRY_OPTIONS[0]);
    else setValue("");
  };

  const selectOptions = useMemo(() => {
    const clear = { value: "__clear__", label: tr("Clear value", "Xóa giá trị") };
    if (field === "leadStatus") return getLocalizedLeadStatusOptions(locale);
    if (field === "leadSource") {
      return [clear, ...getLocalizedLeadSourceOptions(locale)];
    }
    if (field === "rating") {
      return [clear, ...getLocalizedLeadRatingOptions(locale)];
    }
    if (field === "emailOptOut") return boolOptions;
    if (field === "ownerId") {
      return [
        { value: "__clear__", label: tr("Unassigned", "Chưa phân công") },
        ...members.map((m) => ({ value: m.userId, label: m.name })),
      ];
    }
    if (field === "industry") {
      return [clear, ...getLocalizedIndustryOptions(locale)];
    }
    return null;
  }, [boolOptions, field, locale, members, tr]);

  const handleSubmit = async () => {
    setError(null);
    let parsedValue: string | boolean | null = value;
    if (field === "emailOptOut") {
      parsedValue = value === "true";
    } else if (value === "__clear__" || value.trim() === "") {
      parsedValue = null;
    }

    try {
      const result = await massUpdateLeads(
        { ...target, field, value: parsedValue },
        tenantSlug,
      );
      toast.success(
        tr(
          `Updated ${result.updatedCount} lead(s)`,
          `Đã cập nhật ${result.updatedCount} khách hàng tiềm năng`,
        ),
      );
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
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
              {tr("Mass Update Leads", "Cập nhật hàng loạt khách hàng tiềm năng")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Apply a single field update to",
                "Áp dụng cập nhật một trường cho",
              )}{" "}
              <strong className="font-semibold text-slate-900">
                {tr(
                  `${targetCount} selected lead(s)`,
                  `${targetCount} khách hàng tiềm năng đã chọn`,
                )}
              </strong>
              .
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
                <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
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
                      <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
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
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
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
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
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
                "Updating selected leads",
                "Đang cập nhật các khách hàng tiềm năng đã chọn",
              )}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              {tr(
                `Update ${targetCount} Lead${targetCount === 1 ? "" : "s"}`,
                `Cập nhật ${targetCount} khách hàng tiềm năng`,
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

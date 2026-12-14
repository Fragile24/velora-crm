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
import { massUpdateCampaigns } from "../campaigns.api";
import {
  getCampaignStatusOptions,
  getCampaignTypeOptions,
} from "../campaigns.constants";
import type {
  BulkCampaignTarget,
  CampaignMassUpdateField,
} from "../campaigns.types";

interface MassUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkCampaignTarget;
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
  const [field, setField] = useState<CampaignMassUpdateField>("status");
  const [value, setValue] = useState<string>("IN_PROGRESS");
  const [error, setError] = useState<string | null>(null);

  const fieldOptions = useMemo<
    { value: CampaignMassUpdateField; label: string }[]
  >(
    () => [
      { value: "status", label: tr("Status", "Trạng thái") },
      { value: "type", label: tr("Type", "Loại") },
      { value: "ownerId", label: tr("Campaign Owner", "Người phụ trách") },
      { value: "startDate", label: tr("Start Date", "Ngày bắt đầu") },
      { value: "endDate", label: tr("End Date", "Ngày kết thúc") },
    ],
    [tr],
  );

  const handleFieldChange = (nextField: CampaignMassUpdateField) => {
    setField(nextField);
    setError(null);
    if (nextField === "status") setValue("IN_PROGRESS");
    else if (nextField === "type") setValue("EMAIL");
    else if (nextField === "ownerId") {
      setValue(members[0]?.userId ?? "__clear__");
    } else setValue("");
  };

  const selectOptions = useMemo(() => {
    if (field === "status") return getCampaignStatusOptions(locale);
    if (field === "type") return getCampaignTypeOptions(locale);
    if (field === "ownerId") {
      return [
        { value: "__clear__", label: tr("Unassigned", "Chưa phân công") },
        ...members.map((member) => ({
          value: member.userId,
          label: member.name,
        })),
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
      const result = await massUpdateCampaigns(
        { ...target, field, value: parsedValue },
        tenantSlug,
      );
      toast.success(
        tr(
          `Updated ${result.updatedCount} campaign(s)`,
          `Đã cập nhật ${result.updatedCount} chiến dịch`,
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
              {tr("Mass Update Campaigns", "Cập nhật hàng loạt chiến dịch")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Apply a single field update to ",
                "Áp dụng cập nhật một trường cho ",
              )}
              <strong className="font-semibold text-slate-900">
                {tr(
                  `${targetCount} selected campaign(s)`,
                  `${targetCount} chiến dịch đã chọn`,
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
                  handleFieldChange(next as CampaignMassUpdateField);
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
                type="date"
                value={value}
                onValueChange={setValue}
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
                "Updating selected campaigns",
                "Đang cập nhật các chiến dịch đã chọn",
              )}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              {tr(
                `Update ${targetCount} ${
                  targetCount === 1 ? "Campaign" : "Campaigns"
                }`,
                `Cập nhật ${targetCount} chiến dịch`,
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

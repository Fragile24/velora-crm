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
import { massUpdateDeals } from "../deals.api";
import {
  getCurrencyOptions,
  getDealStageOptions,
} from "../deals.constants";
import type { BulkDealTarget, MassUpdateField } from "../deals.types";

interface MassUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BulkDealTarget;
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
  const [field, setField] = useState<MassUpdateField>("stage");
  const [value, setValue] = useState<string>("QUALIFIED");
  const [error, setError] = useState<string | null>(null);

  const fieldOptions = useMemo<{ value: MassUpdateField; label: string }[]>(
    () => [
      { value: "stage", label: tr("Stage", "Giai đoạn") },
      { value: "ownerId", label: tr("Deal Owner", "Người phụ trách") },
      {
        value: "expectedCloseAt",
        label: tr("Expected Close Date", "Ngày chốt dự kiến"),
      },
      { value: "currency", label: tr("Currency", "Tiền tệ") },
    ],
    [tr],
  );

  const stageOptions = useMemo(() => getDealStageOptions(locale), [locale]);
  const currencyOptions = useMemo(() => getCurrencyOptions(locale), [locale]);

  const handleFieldChange = (nextField: MassUpdateField) => {
    setField(nextField);
    setError(null);
    if (nextField === "stage") setValue("QUALIFIED");
    else if (nextField === "ownerId") {
      setValue(members[0]?.userId ?? "__clear__");
    } else if (nextField === "currency") setValue("USD");
    else setValue("");
  };

  const getSelectOptions = () => {
    if (field === "stage") return stageOptions;
    if (field === "currency") return currencyOptions;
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
  };

  const selectOptions = getSelectOptions();

  const handleSubmit = async () => {
    setError(null);
    let parsedValue: string | null = value;
    if (value === "__clear__" || value.trim() === "") {
      parsedValue = null;
    }

    try {
      const result = await massUpdateDeals(
        { ...target, field, value: parsedValue },
        tenantSlug,
      );
      toast.success(
        tr(
          `Updated ${result.updatedCount} deal${result.updatedCount === 1 ? "" : "s"}`,
          `Đã cập nhật ${result.updatedCount} cơ hội`,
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
              {tr("Mass Update Deals", "Cập nhật cơ hội hàng loạt")}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              {tr(
                "Apply a single field update to ",
                "Áp dụng cập nhật một trường cho ",
              )}
              <strong className="font-semibold text-slate-900">
                {tr(
                  `${targetCount} selected deal${targetCount === 1 ? "" : "s"}`,
                  `${targetCount} cơ hội đã chọn`,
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
                "Updating selected deals",
                "Đang cập nhật các cơ hội đã chọn",
              )}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 data-pending:opacity-60"
            >
              {tr(
                `Update ${targetCount} Deal${targetCount === 1 ? "" : "s"}`,
                `Cập nhật ${targetCount} cơ hội`,
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

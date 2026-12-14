"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import { getErrorMessage } from "@/lib/i18n/error-messages";
import { useI18n } from "@/lib/i18n/i18n-context";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const { t, tr, locale } = useI18n();
  const resolvedConfirmLabel = confirmLabel ?? t("common.delete");

  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      pendingAnnouncement={tr("Deleting", "Đang xóa")}
    >
      <AlertDialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <AlertDialogContent className="w-full max-w-md p-6">
        <div className="space-y-2">
          <AlertDialogTitle className="text-base font-semibold text-slate-900">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-slate-600">
            {description}
          </AlertDialogDescription>
        </div>

        <AlertDialogClose
          value="confirm"
          action={onConfirm}
          render={(props, state) => (
            <div className="mt-5 space-y-3">
              {state.error ? (
                <p role="alert" className="text-sm text-red-600">
                  {getErrorMessage(
                    state.error,
                    "Delete failed. Please try again.",
                    "Xóa không thành công. Vui lòng thử lại.",
                    locale,
                  )}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <AlertDialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {t("common.cancel")}
                </AlertDialogClose>
                <button
                  {...props}
                  className="inline-flex h-9 items-center rounded-md bg-red-600 px-3.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {state.pending
                    ? tr("Deleting…", "Đang xóa…")
                    : resolvedConfirmLabel}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}

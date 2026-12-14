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

interface BillingRejectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
}

export function BillingRejectDialog({
  open,
  onOpenChange,
  onConfirm,
}: BillingRejectDialogProps) {
  const { tr, locale } = useI18n();

  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      pendingAnnouncement={tr("Rejecting", "Đang từ chối")}
    >
      <AlertDialogBackdrop className="fixed inset-0 bg-slate-950/50" />
      <AlertDialogContent className="w-full max-w-md p-6">
        <div className="space-y-2">
          <AlertDialogTitle className="text-base font-semibold text-[var(--text-primary)]">
            {tr("Reject this transfer?", "Từ chối giao dịch chuyển khoản này?")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-[var(--text-muted)]">
            {tr(
              "The payment will be closed and the plan will not change. The customer can start a new transfer.",
              "Giao dịch sẽ được đóng và gói dịch vụ không thay đổi. Khách hàng có thể tạo yêu cầu chuyển khoản mới.",
            )}
          </AlertDialogDescription>
        </div>

        <AlertDialogClose
          value="reject"
          action={onConfirm}
          render={(props, state) => (
            <div className="mt-5 space-y-3">
              {state.error ? (
                <p role="alert" className="text-sm text-red-600">
                  {getErrorMessage(
                    state.error,
                    "Could not reject transfer. Please try again.",
                    "Không thể từ chối chuyển khoản. Vui lòng thử lại.",
                    locale,
                  )}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <AlertDialogClose className="inline-flex h-9 items-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control)] px-3.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-control-hover)]">
                  {tr("Keep payment", "Giữ giao dịch")}
                </AlertDialogClose>
                <button
                  {...props}
                  className="inline-flex h-9 items-center rounded-md bg-red-600 px-3.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {state.pending
                    ? tr("Rejecting…", "Đang từ chối…")
                    : tr("Reject transfer", "Từ chối chuyển khoản")}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}

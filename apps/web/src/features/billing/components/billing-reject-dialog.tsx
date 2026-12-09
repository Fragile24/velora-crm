"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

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
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <AlertDialogContent className="w-full max-w-md p-6">
        <div className="space-y-2">
          <AlertDialogTitle className="text-base font-semibold text-slate-900">
            Reject this transfer?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-slate-600">
            The payment will be closed and the plan will not change. The
            customer can start a new transfer.
          </AlertDialogDescription>
        </div>

        <AlertDialogClose
          value="reject"
          action={onConfirm}
          render={(props, state) => (
            <div className="mt-5 space-y-3">
              {state.error instanceof Error ? (
                <p role="alert" className="text-sm text-red-600">
                  {state.error.message}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <AlertDialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Keep payment
                </AlertDialogClose>
                <button
                  {...props}
                  className="inline-flex h-9 items-center rounded-md bg-red-600 px-3.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {state.pending ? "Rejecting…" : "Reject transfer"}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}

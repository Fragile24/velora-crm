"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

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
  confirmLabel = "Delete",
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      pendingAnnouncement="Deleting"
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
              {state.error instanceof Error ? (
                <p role="alert" className="text-sm text-red-600">
                  {state.error.message}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <AlertDialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Cancel
                </AlertDialogClose>
                <button
                  {...props}
                  className="inline-flex h-9 items-center rounded-md bg-red-600 px-3.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {state.pending ? "Deleting…" : confirmLabel}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}

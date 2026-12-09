"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { CopyIcon } from "lucide-react";
import Image from "next/image";
import { formatBillingAmount } from "../billing.format";
import type {
  BankTransferInfo,
  BillingPayment,
} from "../billing.types";

interface BillingBankTransferProps {
  bank: BankTransferInfo;
  payment: BillingPayment;
  canManage: boolean;
  busy: boolean;
  locale: string;
  onTransferred: () => void;
}

async function copyValue(value: string, label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error(`Could not copy ${label.toLowerCase()}`);
  }
}

function DetailRow({
  label,
  value,
  copyLabel,
}: {
  label: string;
  value: string;
  copyLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="inline-flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-sm text-slate-900">
          {value}
        </span>
        {copyLabel ? (
          <button
            type="button"
            aria-label={`Copy ${copyLabel}`}
            onClick={() => void copyValue(value, copyLabel)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </span>
    </div>
  );
}

export function BillingBankTransfer({
  bank,
  payment,
  canManage,
  busy,
  locale,
  onTransferred,
}: BillingBankTransferProps) {
  const paid = payment.status === "PAID";

  return (
    <section
      aria-label="Bank transfer details"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Bank transfer
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Transfer the exact amount and keep the note unchanged so we can
            match your payment.
          </p>
        </div>
        <p className="text-lg font-semibold text-slate-900 tabular-nums">
          {formatBillingAmount(bank.amount, bank.currency, locale)}
        </p>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="flex justify-center sm:justify-start">
          <Image
            src={bank.qrUrl}
            alt="QR code for this bank transfer"
            width={196}
            height={196}
            unoptimized
            className="h-[196px] w-[196px] rounded-lg border border-slate-200 bg-white p-2"
          />
        </div>

        <div className="divide-y divide-slate-100">
          {bank.bankName ? (
            <DetailRow label="Bank" value={bank.bankName} />
          ) : null}
          {bank.accountName ? (
            <DetailRow label="Account name" value={bank.accountName} />
          ) : null}
          <DetailRow
            label="Account number"
            value={bank.accountNumber}
            copyLabel="Account number"
          />
          <DetailRow label="Transfer note" value={bank.memo} copyLabel="Note" />
          <DetailRow label="Reference" value={payment.reference} />
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        {paid ? (
          <p className="text-sm font-medium text-emerald-800">
            Payment received. Your plan is active.
          </p>
        ) : payment.status === "AWAITING_REVIEW" ? (
          <p className="text-sm text-amber-900">
            Transfer reported. An owner or admin will confirm it shortly.
          </p>
        ) : payment.status === "CANCELLED" ||
          payment.status === "EXPIRED" ||
          payment.status === "FAILED" ? (
          <p className="text-sm text-slate-600">
            This transfer request is closed. Start a new payment to try again.
          </p>
        ) : canManage ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              After transferring, let your team know so they can confirm it.
            </p>
            <Button
              type="button"
              disabled={busy}
              onClick={onTransferred}
              className="inline-flex h-9 items-center rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {busy ? "Saving…" : "I've transferred"}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Ask an owner or admin to confirm the transfer after you send it.
          </p>
        )}
      </div>
    </section>
  );
}

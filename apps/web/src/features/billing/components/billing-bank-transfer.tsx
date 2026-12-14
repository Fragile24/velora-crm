"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { CopyIcon } from "lucide-react";
import Image from "next/image";
import { useI18n } from "@/lib/i18n/i18n-context";
import { formatBillingAmount } from "../billing.format";
import type { BankTransferInfo, BillingPayment } from "../billing.types";

interface BillingBankTransferProps {
  bank: BankTransferInfo;
  payment: BillingPayment;
  canManage: boolean;
  busy: boolean;
  locale?: string;
  onTransferred: () => void;
}

type TranslateFn = (en: string, vi: string) => string;

async function copyValue(
  value: string,
  label: string,
  tr: TranslateFn,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(tr(`${label} copied`, `Đã sao chép ${label.toLowerCase()}`));
  } catch {
    toast.error(
      tr(
        `Could not copy ${label.toLowerCase()}`,
        `Không thể sao chép ${label.toLowerCase()}`,
      ),
    );
  }
}

function DetailRow({
  label,
  value,
  copyLabel,
  tr,
}: {
  label: string;
  value: string;
  copyLabel?: string;
  tr: TranslateFn;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-sm text-[var(--text-muted)]">{label}</span>
      <span className="inline-flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-sm text-[var(--text-primary)]">
          {value}
        </span>
        {copyLabel ? (
          <button
            type="button"
            aria-label={tr(
              `Copy ${copyLabel}`,
              `Sao chép ${copyLabel.toLowerCase()}`,
            )}
            onClick={() => void copyValue(value, copyLabel, tr)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-control)] bg-[var(--surface-control-on-card)] text-[var(--text-muted)] hover:bg-[var(--surface-control-hover)] hover:text-[var(--text-primary)]"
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
  const { tr, locale: ctxLocale } = useI18n();
  const activeLocale = locale ?? ctxLocale;
  const paid = payment.status === "PAID";

  return (
    <section
      aria-label={tr("Bank transfer details", "Thông tin chuyển khoản ngân hàng")}
      className="crm-surface-card rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {tr("Bank transfer", "Chuyển khoản ngân hàng")}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            {tr(
              "Transfer the exact amount and keep the note unchanged so we can match your payment.",
              "Chuyển đúng số tiền và giữ nguyên nội dung chuyển khoản để hệ thống đối soát chính xác.",
            )}
          </p>
        </div>
        <p className="text-lg font-semibold text-[var(--text-primary)] tabular-nums">
          {formatBillingAmount(bank.amount, bank.currency, activeLocale)}
        </p>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="flex justify-center sm:justify-start">
          <Image
            src={bank.qrUrl}
            alt={tr(
              "QR code for this bank transfer",
              "Mã QR chuyển khoản ngân hàng",
            )}
            width={196}
            height={196}
            unoptimized
            className="h-[196px] w-[196px] rounded-lg border border-[var(--border-subtle)] bg-white p-2"
          />
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {bank.bankName ? (
            <DetailRow
              label={tr("Bank", "Ngân hàng")}
              value={bank.bankName}
              tr={tr}
            />
          ) : null}
          {bank.accountName ? (
            <DetailRow
              label={tr("Account name", "Chủ tài khoản")}
              value={bank.accountName}
              tr={tr}
            />
          ) : null}
          <DetailRow
            label={tr("Account number", "Số tài khoản")}
            value={bank.accountNumber}
            copyLabel={tr("Account number", "Số tài khoản")}
            tr={tr}
          />
          <DetailRow
            label={tr("Transfer note", "Nội dung chuyển khoản")}
            value={bank.memo}
            copyLabel={tr("Note", "Nội dung")}
            tr={tr}
          />
          <DetailRow
            label={tr("Reference", "Mã tham chiếu")}
            value={payment.reference}
            tr={tr}
          />
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        {paid ? (
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            {tr(
              "Payment received. Your plan is active.",
              "Đã nhận thanh toán. Gói dịch vụ của bạn đã hoạt động.",
            )}
          </p>
        ) : payment.status === "AWAITING_REVIEW" ? (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            {tr(
              "Transfer reported. Our billing team will confirm it shortly.",
              "Đã báo chuyển khoản. Bộ phận thanh toán sẽ xác nhận trong thời gian sớm nhất.",
            )}
          </p>
        ) : payment.status === "CANCELLED" ||
          payment.status === "EXPIRED" ||
          payment.status === "FAILED" ? (
          <p className="text-sm text-[var(--text-muted)]">
            {tr(
              "This transfer request is closed. Start a new payment to try again.",
              "Yêu cầu chuyển khoản này đã đóng. Hãy tạo giao dịch mới để thử lại.",
            )}
          </p>
        ) : canManage ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-muted)]">
              {tr(
                "After transferring, mark it sent so our billing team can verify it.",
                "Sau khi chuyển khoản, nhấn nút bên cạnh để bộ phận thanh toán đối soát.",
              )}
            </p>
            <Button
              type="button"
              disabled={busy}
              onClick={onTransferred}
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {busy
                ? tr("Saving…", "Đang lưu…")
                : tr("I've transferred", "Tôi đã chuyển khoản")}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            {tr(
              "Ask a workspace admin to mark the transfer sent once paid.",
              "Hãy nhờ quản trị viên không gian làm việc xác nhận đã chuyển khoản sau khi thanh toán.",
            )}
          </p>
        )}
      </div>
    </section>
  );
}

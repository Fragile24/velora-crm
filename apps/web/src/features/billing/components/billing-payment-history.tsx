"use client";

import { Button } from "@ui-sdk/react/button";
import {
  BILLING_PROVIDER_LABELS,
  BILLING_STATUS_LABELS,
  billingStatusClass,
  formatBillingAmount,
  formatBillingDate,
} from "../billing.format";
import type { BillingPayment } from "../billing.types";

interface BillingPaymentHistoryProps {
  payments: BillingPayment[];
  canManage: boolean;
  busy: string | null;
  locale: string;
  onConfirm: (paymentId: string) => void;
  onReject: (paymentId: string) => void;
}

export function BillingPaymentHistory({
  payments,
  canManage,
  busy,
  locale,
  onConfirm,
  onReject,
}: BillingPaymentHistoryProps) {
  return (
    <section aria-label="Payment history" className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Payment history
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">
          Recent charges and transfers for this workspace.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="crm-table-wrapper">
          <table className="crm-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col">Method</th>
                <th scope="col" className="text-right">
                  Amount
                </th>
                <th scope="col">Status</th>
                {canManage ? (
                  <th scope="col" className="w-40 text-right">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No payments yet. Your first paid plan will appear here.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => {
                  const reviewable =
                    canManage &&
                    payment.provider === "BANK" &&
                    (payment.status === "PENDING" ||
                      payment.status === "AWAITING_REVIEW");
                  return (
                    <tr key={payment.id}>
                      <td className="whitespace-nowrap text-sm text-slate-600">
                        {formatBillingDate(payment.createdAt, locale) ?? "—"}
                      </td>
                      <td className="text-sm text-slate-900">
                        {payment.description ?? `${payment.plan} plan`}
                        <span className="ml-2 font-mono text-xs text-slate-500">
                          {payment.reference}
                        </span>
                      </td>
                      <td className="text-sm text-slate-700">
                        {BILLING_PROVIDER_LABELS[payment.provider]}
                      </td>
                      <td className="whitespace-nowrap text-right text-sm font-medium text-slate-900 tabular-nums">
                        {formatBillingAmount(
                          payment.amount,
                          payment.currency,
                          locale,
                        )}
                      </td>
                      <td>
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${billingStatusClass(
                            payment.status,
                          )}`}
                        >
                          {BILLING_STATUS_LABELS[payment.status]}
                        </span>
                      </td>
                      {canManage ? (
                        <td className="text-right">
                          {reviewable ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                disabled={busy !== null}
                                onClick={() => onConfirm(payment.id)}
                                className="inline-flex h-7 items-center rounded-md bg-blue-700 px-2.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                              >
                                {busy === `confirm:${payment.id}`
                                  ? "Saving…"
                                  : "Confirm"}
                              </Button>
                              <Button
                                type="button"
                                disabled={busy !== null}
                                onClick={() => onReject(payment.id)}
                                className="inline-flex h-7 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                              >
                                {busy === `reject:${payment.id}`
                                  ? "Saving…"
                                  : "Reject"}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

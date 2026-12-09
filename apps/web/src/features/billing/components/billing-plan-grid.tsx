"use client";

import { Button } from "@ui-sdk/react/button";
import {
  CheckIcon,
  CreditCardIcon,
  LandmarkIcon,
  SmartphoneIcon,
} from "lucide-react";
import { formatBillingAmount } from "../billing.format";
import type {
  BillingInterval,
  BillingPlan,
  BillingPlanId,
  BillingProviders,
  BillingProviderId,
} from "../billing.types";

interface BillingPlanGridProps {
  plans: BillingPlan[];
  interval: BillingInterval;
  onIntervalChange: (next: BillingInterval) => void;
  providers: BillingProviders;
  currentPlan: BillingPlanId;
  canManage: boolean;
  busy: string | null;
  locale: string;
  onCheckout: (plan: BillingPlanId, provider: BillingProviderId) => void;
}

const METHODS: readonly {
  provider: BillingProviderId;
  label: string;
  icon: typeof CreditCardIcon;
}[] = [
  { provider: "STRIPE", label: "Pay by card", icon: CreditCardIcon },
  { provider: "MOMO", label: "Pay with MoMo", icon: SmartphoneIcon },
  { provider: "BANK", label: "Bank transfer", icon: LandmarkIcon },
];

export function BillingPlanGrid({
  plans,
  interval,
  onIntervalChange,
  providers,
  currentPlan,
  canManage,
  busy,
  locale,
  onCheckout,
}: BillingPlanGridProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Choose a plan
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Paid plans include every module for the whole workspace.
          </p>
        </div>

        <div
          role="group"
          aria-label="Billing period"
          className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
        >
          <button
            type="button"
            aria-pressed={interval === "MONTHLY"}
            onClick={() => onIntervalChange("MONTHLY")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              interval === "MONTHLY"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={interval === "YEARLY"}
            onClick={() => onIntervalChange("YEARLY")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              interval === "YEARLY"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Yearly
          </button>
        </div>
      </div>

      {!canManage ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
          Only owners and admins can change the plan.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          return (
            <article
              key={plan.id}
              className={`flex flex-col rounded-xl border bg-white p-5 ${
                isCurrent ? "border-slate-900" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {plan.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {plan.summary}
                  </p>
                </div>
                {isCurrent ? (
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    Current plan
                  </span>
                ) : null}
              </div>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <CheckIcon
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4">
                {METHODS.map((method) => {
                  const provider =
                    method.provider === "STRIPE"
                      ? providers.stripe
                      : method.provider === "MOMO"
                        ? providers.momo
                        : providers.bank;
                  const price = plan.prices[provider.currency][interval];
                  const disabled =
                    !canManage || !provider.enabled || busy !== null;
                  const busyKey = `${plan.id}:${method.provider}`;
                  const Icon = method.icon;
                  return (
                    <Button
                      key={method.provider}
                      type="button"
                      disabled={disabled}
                      onClick={() => onCheckout(plan.id, method.provider)}
                      className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon
                          className="h-4 w-4 text-slate-500"
                          aria-hidden="true"
                        />
                        {busy === busyKey ? "Starting…" : method.label}
                      </span>
                      <span className="tabular-nums text-slate-600">
                        {formatBillingAmount(
                          price,
                          provider.currency,
                          locale,
                        )}{" "}
                        {interval === "MONTHLY" ? "/ mo" : "/ yr"}
                      </span>
                    </Button>
                  );
                })}

                {!providers.stripe.enabled ||
                !providers.momo.enabled ||
                !providers.bank.enabled ? (
                  <p className="text-xs text-slate-500">
                    Some payment methods are not available yet.
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

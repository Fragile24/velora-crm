"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { getDeal } from "../deals.api";
import type { DealRecord } from "../deals.types";
import { DealForm } from "./deal-form";

export function EditDealClient({ dealId }: { dealId: string }) {
  const { tenantSlug } = useTenant();
  const { tr } = useI18n();
  const [deal, setDeal] = useState<DealRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDeal(dealId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setDeal(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "__not_found__");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dealId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          {tr("Loading deal…", "Đang tải cơ hội…")}
        </p>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {!error || error === "__not_found__"
            ? tr("Deal not found", "Không tìm thấy cơ hội")
            : error}
        </p>
        <Link
          href="/deals"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Deals", "← Quay lại danh sách cơ hội")}
        </Link>
      </div>
    );
  }

  return <DealForm mode="edit" initialDeal={deal} />;
}

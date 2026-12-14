"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import { getCampaign } from "../campaigns.api";
import type { CampaignRecord } from "../campaigns.types";
import { CampaignForm } from "./campaign-form";

export function EditCampaignClient({ campaignId }: { campaignId: string }) {
  const { tenantSlug } = useTenant();
  const { tr } = useI18n();
  const [campaign, setCampaign] = useState<CampaignRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCampaign(campaignId, tenantSlug)
      .then((data) => {
        if (!active) return;
        setCampaign(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : tr("Campaign not found", "Không tìm thấy chiến dịch"),
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [campaignId, tenantSlug, tr]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">
          {tr("Loading campaign…", "Đang tải chiến dịch…")}
        </p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? tr("Campaign not found", "Không tìm thấy chiến dịch")}
        </p>
        <Link
          href="/campaigns"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {tr("← Back to Campaigns", "← Quay lại danh sách chiến dịch")}
        </Link>
      </div>
    );
  }

  return <CampaignForm mode="edit" initialCampaign={campaign} />;
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-context";
import { getCampaign } from "../campaigns.api";
import type { CampaignRecord } from "../campaigns.types";
import { CampaignForm } from "./campaign-form";

export function EditCampaignClient({ campaignId }: { campaignId: string }) {
  const { tenantSlug } = useTenant();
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
        setError(err instanceof Error ? err.message : "Campaign not found");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [campaignId, tenantSlug]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <p className="text-sm text-slate-500">Loading campaign…</p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
        <p role="alert" className="text-sm text-red-600">
          {error ?? "Campaign not found"}
        </p>
        <Link
          href="/campaigns"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Campaigns
        </Link>
      </div>
    );
  }

  return <CampaignForm mode="edit" initialCampaign={campaign} />;
}

export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { EditCampaignClient } from "@/features/campaigns/components/edit-campaign-client";
import { CampaignPlanGate } from "@/features/campaigns/components/campaign-plan-gate";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <CampaignPlanGate>
      <EditCampaignClient campaignId={id} />
    </CampaignPlanGate>
  );
}

export default function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CrmShell>
      <Suspense         fallback={
          <LocalizedFallback
            en="Loading campaign…"
            vi="Đang tải chiến dịch…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }>
        <Content params={params} />
      </Suspense>
    </CrmShell>
  );
}
import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { CampaignDetailView } from "@/features/campaigns/components/campaign-detail-view";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignDetailView campaignId={id} />;
}

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CrmShell>
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">Loading campaign details…</div>}>
        <Content params={params} />
      </Suspense>
    </CrmShell>
  );
}
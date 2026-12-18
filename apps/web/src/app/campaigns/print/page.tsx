import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { CampaignsPrintView } from "@/features/campaigns/components/campaigns-print-view";
import { CampaignPlanGate } from "@/features/campaigns/components/campaign-plan-gate";

export default function CampaignsPrintPage() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing campaigns print view…"
          vi="Đang chuẩn bị bản in chiến dịch…"
        />
      }
    >
      <CampaignPlanGate>
        <CampaignsPrintView />
      </CampaignPlanGate>
    </Suspense>
  );
}
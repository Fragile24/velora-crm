import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { CampaignsPrintView } from "@/features/campaigns/components/campaigns-print-view";

export default function CampaignsPrintPage() {
  return (
    <Suspense       fallback={
        <LocalizedFallback
          en="Preparing campaigns print view…"
          vi="Đang chuẩn bị bản in chiến dịch…"
        />
      }>
      <CampaignsPrintView />
    </Suspense>
  );
}
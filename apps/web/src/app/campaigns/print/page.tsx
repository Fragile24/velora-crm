import { Suspense } from "react";
import { CampaignsPrintView } from "@/features/campaigns/components/campaigns-print-view";

export default function CampaignsPrintPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Preparing campaigns print view…</div>}>
      <CampaignsPrintView />
    </Suspense>
  );
}
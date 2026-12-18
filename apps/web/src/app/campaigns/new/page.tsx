export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { CampaignForm } from "@/features/campaigns/components/campaign-form";
import { CampaignPlanGate } from "@/features/campaigns/components/campaign-plan-gate";

export default function NewCampaignPage() {
  return (
    <CrmShell>
      <CampaignPlanGate>
        <CampaignForm mode="create" />
      </CampaignPlanGate>
    </CrmShell>
  );
}
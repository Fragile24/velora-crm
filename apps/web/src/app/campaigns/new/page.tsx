import { CrmShell } from "@/components/crm/crm-shell";
import { CampaignForm } from "@/features/campaigns/components/campaign-form";

export default function NewCampaignPage() {
  return (
    <CrmShell>
      <CampaignForm mode="create" />
    </CrmShell>
  );
}
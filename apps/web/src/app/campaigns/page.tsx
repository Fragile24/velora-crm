export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { CampaignsWorkspace } from "@/features/campaigns/components/campaigns-workspace";

export default function CampaignsPage() {
  return (
    <CrmShell>
      <CampaignsWorkspace />
    </CrmShell>
  );
}
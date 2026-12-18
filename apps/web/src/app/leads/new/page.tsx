export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { LeadForm } from "@/features/leads/components/lead-form";

export default function NewLeadPage() {
  return (
    <CrmShell>
      <LeadForm mode="create" />
    </CrmShell>
  );
}

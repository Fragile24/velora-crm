export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { LeadsWorkspace } from "@/features/leads/components/leads-workspace";

export default function LeadsPage() {
  return (
    <CrmShell>
      <LeadsWorkspace />
    </CrmShell>
  );
}

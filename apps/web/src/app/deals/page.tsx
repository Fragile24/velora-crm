export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { DealsWorkspace } from "@/features/deals/components/deals-workspace";

export default function DealsPage() {
  return (
    <CrmShell>
      <DealsWorkspace />
    </CrmShell>
  );
}

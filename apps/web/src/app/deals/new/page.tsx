export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { DealForm } from "@/features/deals/components/deal-form";

export default function NewDealPage() {
  return (
    <CrmShell>
      <DealForm mode="create" />
    </CrmShell>
  );
}

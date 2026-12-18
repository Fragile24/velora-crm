export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { ActivitiesWorkspace } from "@/features/activities/components/activities-workspace";

export default function Page() {
  return (
    <CrmShell>
      <ActivitiesWorkspace moduleType="MEETING" />
    </CrmShell>
  );
}
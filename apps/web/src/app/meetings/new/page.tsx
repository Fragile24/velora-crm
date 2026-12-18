export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { ActivityForm } from "@/features/activities/components/activity-form";

export default function Page() {
  return (
    <CrmShell>
      <ActivityForm moduleType="MEETING" mode="create" />
    </CrmShell>
  );
}
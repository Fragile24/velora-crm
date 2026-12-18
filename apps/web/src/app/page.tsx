export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { HomeOverview } from "@/components/home-overview";

export default function Home() {
  return (
    <CrmShell>
      <HomeOverview />
    </CrmShell>
  );
}

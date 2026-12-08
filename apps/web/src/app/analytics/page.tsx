import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { AnalyticsWorkspace } from "@/features/analytics/components/analytics-workspace";

export default function AnalyticsPage() {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="p-8 text-sm text-slate-500">
            Loading analytics workspace…
          </div>
        }
      >
        <AnalyticsWorkspace />
      </Suspense>
    </CrmShell>
  );
}

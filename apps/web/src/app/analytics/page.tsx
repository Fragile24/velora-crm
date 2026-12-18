export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { AnalyticsWorkspace } from "@/features/analytics/components/analytics-workspace";

export default function AnalyticsPage() {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading analytics workspace…"
            vi="Đang tải không gian phân tích…"
          />
        }
      >
        <AnalyticsWorkspace />
      </Suspense>
    </CrmShell>
  );
}

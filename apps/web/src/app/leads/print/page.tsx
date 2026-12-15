import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { LeadsPrintView } from "@/features/leads/components/leads-print-view";

export default function LeadsPrintPage() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing leads print view…"
          vi="Đang chuẩn bị bản in khách hàng tiềm năng…"
        />
      }
    >
      <LeadsPrintView />
    </Suspense>
  );
}

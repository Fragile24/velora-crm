import { Suspense } from "react";
import { LeadsPrintView } from "@/features/leads/components/leads-print-view";

export default function LeadsPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Preparing leads print view…
        </div>
      }
    >
      <LeadsPrintView />
    </Suspense>
  );
}

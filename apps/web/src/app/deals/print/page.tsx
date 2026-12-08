import { Suspense } from "react";
import { DealsPrintView } from "@/features/deals/components/deals-print-view";

export default function DealsPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Preparing deals print view…
        </div>
      }
    >
      <DealsPrintView />
    </Suspense>
  );
}

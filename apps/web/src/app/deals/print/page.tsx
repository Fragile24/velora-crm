import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { DealsPrintView } from "@/features/deals/components/deals-print-view";

export default function DealsPrintPage() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing deals print view…"
          vi="Đang chuẩn bị bản in cơ hội…"
        />
      }
    >
      <DealsPrintView />
    </Suspense>
  );
}

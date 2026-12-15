import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { ActivitiesPrintView } from "@/features/activities/components/activities-print-view";

export default function Page() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing print view…"
          vi="Đang chuẩn bị bản in…"
        />
      }
    >
      <ActivitiesPrintView moduleType="MEETING" />
    </Suspense>
  );
}
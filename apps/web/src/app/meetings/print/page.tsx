import { Suspense } from "react";
import { ActivitiesPrintView } from "@/features/activities/components/activities-print-view";

export default function Page() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-500">Preparing print view…</div>}
    >
      <ActivitiesPrintView moduleType="MEETING" />
    </Suspense>
  );
}
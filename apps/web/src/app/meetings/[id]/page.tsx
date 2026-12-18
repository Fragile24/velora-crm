export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { ActivityDetailView } from "@/features/activities/components/activity-detail-view";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActivityDetailView moduleType="MEETING" activityId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading details…"
            vi="Đang tải chi tiết…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }
      >
        <Content params={params} />
      </Suspense>
    </CrmShell>
  );
}
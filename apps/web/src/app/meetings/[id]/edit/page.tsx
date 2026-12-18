export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { EditActivityClient } from "@/features/activities/components/edit-activity-client";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditActivityClient moduleType="MEETING" activityId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading record…"
            vi="Đang tải bản ghi…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }
      >
        <Content params={params} />
      </Suspense>
    </CrmShell>
  );
}
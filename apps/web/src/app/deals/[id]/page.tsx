import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { DealDetailView } from "@/features/deals/components/deal-detail-view";

async function DealDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DealDetailView dealId={id} />;
}

export default function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading deal details…
          </div>
        }
      >
        <DealDetailContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

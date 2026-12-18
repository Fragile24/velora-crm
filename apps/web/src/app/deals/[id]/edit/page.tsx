export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { EditDealClient } from "@/features/deals/components/edit-deal-client";

async function EditDealContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditDealClient dealId={id} />;
}

export default function EditDealPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading deal…"
            vi="Đang tải cơ hội…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }
      >
        <EditDealContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

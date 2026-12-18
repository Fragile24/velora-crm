export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { EditLeadClient } from "@/features/leads/components/edit-lead-client";

async function EditLeadContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditLeadClient leadId={id} />;
}

export default function EditLeadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading lead…"
            vi="Đang tải khách hàng tiềm năng…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }
      >
        <EditLeadContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

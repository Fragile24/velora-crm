import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { EditAccountClient } from "@/features/accounts/components/edit-account-client";

async function EditAccountContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditAccountClient accountId={id} />;
}

export default function EditAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading account…
          </div>
        }
      >
        <EditAccountContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { EditCompanyClient } from "@/features/companies/components/edit-company-client";

async function EditCompanyContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditCompanyClient companyId={id} />;
}

export default function EditCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading company…
          </div>
        }
      >
        <EditCompanyContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

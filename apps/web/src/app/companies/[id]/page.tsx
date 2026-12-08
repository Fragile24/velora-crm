import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { CompanyDetailView } from "@/features/companies/components/company-detail-view";

async function CompanyDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CompanyDetailView companyId={id} />;
}

export default function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading company details…
          </div>
        }
      >
        <CompanyDetailContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

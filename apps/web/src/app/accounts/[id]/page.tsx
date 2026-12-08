import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { AccountDetailView } from "@/features/accounts/components/account-detail-view";

async function AccountDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AccountDetailView accountId={id} />;
}

export default function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading account details…
          </div>
        }
      >
        <AccountDetailContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { OrganizationWorkspace } from "@/features/organization/components/organization-workspace";

export default function OrganizationPage() {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-6xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading organization settings…
          </div>
        }
      >
        <OrganizationWorkspace />
      </Suspense>
    </CrmShell>
  );
}

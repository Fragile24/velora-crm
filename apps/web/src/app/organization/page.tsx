import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { OrganizationWorkspace } from "@/features/organization/components/organization-workspace";

export default function OrganizationPage() {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <div className="w-full px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-7">
            Loading organization settings…
          </div>
        }
      >
        <OrganizationWorkspace />
      </Suspense>
    </CrmShell>
  );
}

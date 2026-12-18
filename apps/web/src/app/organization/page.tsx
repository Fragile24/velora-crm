export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { OrganizationWorkspace } from "@/features/organization/components/organization-workspace";

export default function OrganizationPage() {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading organization settings…"
            vi="Đang tải cài đặt tổ chức…"
            className="w-full px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-7"
          />
        }
      >
        <OrganizationWorkspace />
      </Suspense>
    </CrmShell>
  );
}

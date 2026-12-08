import { CrmShell } from "@/components/crm/crm-shell";
import { CompaniesWorkspace } from "@/features/companies/components/companies-workspace";

export default function CompaniesPage() {
  return (
    <CrmShell>
      <CompaniesWorkspace />
    </CrmShell>
  );
}

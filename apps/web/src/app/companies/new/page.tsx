import { CrmShell } from "@/components/crm/crm-shell";
import { CompanyForm } from "@/features/companies/components/company-form";

export default function NewCompanyPage() {
  return (
    <CrmShell>
      <CompanyForm mode="create" />
    </CrmShell>
  );
}

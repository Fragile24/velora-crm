export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { AccountForm } from "@/features/accounts/components/account-form";

export default function NewAccountPage() {
  return (
    <CrmShell>
      <AccountForm mode="create" />
    </CrmShell>
  );
}

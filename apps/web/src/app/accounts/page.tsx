export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { AccountsWorkspace } from "@/features/accounts/components/accounts-workspace";

export default function AccountsPage() {
  return (
    <CrmShell>
      <AccountsWorkspace />
    </CrmShell>
  );
}

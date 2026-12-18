export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { AccountView } from "@/features/account/components/account-view";

export default function AccountPage() {
  return (
    <CrmShell>
      <AccountView />
    </CrmShell>
  );
}

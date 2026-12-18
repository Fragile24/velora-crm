export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { ContactsWorkspace } from "@/features/contacts/components/contacts-workspace";

export default function ContactsPage() {
  return (
    <CrmShell>
      <ContactsWorkspace />
    </CrmShell>
  );
}

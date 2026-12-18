export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { ContactForm } from "@/features/contacts/components/contact-form";

export default function NewContactPage() {
  return (
    <CrmShell>
      <ContactForm mode="create" />
    </CrmShell>
  );
}

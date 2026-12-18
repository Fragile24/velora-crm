export const instant = false;

import { CrmShell } from "@/components/crm/crm-shell";
import { DocumentsWorkspace } from "@/features/documents/components/documents-workspace";

export default function DocumentsPage() {
  return (
    <CrmShell>
      <DocumentsWorkspace />
    </CrmShell>
  );
}

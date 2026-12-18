export const instant = false;

import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { ContactDetailView } from "@/features/contacts/components/contact-detail-view";

async function ContactDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContactDetailView contactId={id} />;
}

export default function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <CrmShell>
      <Suspense
        fallback={
          <LocalizedFallback
            en="Loading contact details…"
            vi="Đang tải chi tiết liên hệ…"
            className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6"
          />
        }
      >
        <ContactDetailContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

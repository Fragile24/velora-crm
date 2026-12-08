import { Suspense } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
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
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-sm text-slate-500 sm:px-6">
            Loading contact details…
          </div>
        }
      >
        <ContactDetailContent params={params} />
      </Suspense>
    </CrmShell>
  );
}

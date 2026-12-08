import { Suspense } from "react";
import { ContactsPrintView } from "@/features/contacts/components/contacts-print-view";

export default function ContactsPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Preparing contacts print view…
        </div>
      }
    >
      <ContactsPrintView />
    </Suspense>
  );
}

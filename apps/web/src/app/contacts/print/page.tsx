import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { ContactsPrintView } from "@/features/contacts/components/contacts-print-view";

export default function ContactsPrintPage() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing contacts print view…"
          vi="Đang chuẩn bị bản in liên hệ…"
        />
      }
    >
      <ContactsPrintView />
    </Suspense>
  );
}

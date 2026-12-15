import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { AccountsPrintView } from "@/features/accounts/components/accounts-print-view";

export default function AccountsPrintPage() {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing accounts print view…"
          vi="Đang chuẩn bị bản in công ty…"
        />
      }
    >
      <AccountsPrintView />
    </Suspense>
  );
}

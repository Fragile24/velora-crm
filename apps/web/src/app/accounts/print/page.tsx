import { Suspense } from "react";
import { AccountsPrintView } from "@/features/accounts/components/accounts-print-view";

export default function AccountsPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Preparing accounts print view…
        </div>
      }
    >
      <AccountsPrintView />
    </Suspense>
  );
}

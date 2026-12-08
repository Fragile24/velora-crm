import { Suspense } from "react";
import { CompaniesPrintView } from "@/features/companies/components/companies-print-view";

export default function CompaniesPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Preparing companies print view…
        </div>
      }
    >
      <CompaniesPrintView />
    </Suspense>
  );
}

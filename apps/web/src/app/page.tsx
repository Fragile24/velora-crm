import { Button } from "@ui-sdk/react/button";
import { ArrowRightIcon, PlusIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { CrmShell } from "@/components/crm/crm-shell";

export default function Home() {
  return (
    <CrmShell>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Multi-Tenant PostgreSQL RLS · Next.js · NestJS · ui-sdk · Bun
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Velora CRM Workspace
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            Manage tenant-isolated pipelines starting with the reference{" "}
            <strong className="font-semibold text-slate-900">Leads</strong>{" "}
            module.
          </p>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <UsersRoundIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Leads Module
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Filter, sort, paginate, bulk select, mass update, mass email,
                  mass delete, export CSV/JSON, and print view.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                render={<Link href="/leads/new" />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <PlusIcon className="h-4 w-4" aria-hidden="true" />
                <span>Create Lead</span>
              </Button>
              <Button
                render={<Link href="/leads" />}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
              >
                <span>Open Leads</span>
                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        <ApiStatus />
      </div>
    </CrmShell>
  );
}

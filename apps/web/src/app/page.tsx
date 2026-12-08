import { ApiStatus } from "@/components/api-status";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          Next.js · NestJS · Prisma · PostgreSQL · ui-sdk
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">Velora CRM</h1>
        <p className="max-w-xl text-base text-neutral-600 dark:text-neutral-300">
          Full-stack CRM starter configured with React 19, Tailwind CSS,{" "}
          <code className="font-mono">@ui-sdk/react</code>, NestJS, and Prisma
          on PostgreSQL.
        </p>
      </header>

      <ApiStatus />
    </main>
  );
}

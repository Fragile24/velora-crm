import { Suspense } from "react";
import { InviteAcceptanceView } from "@/features/organization/components/invite-acceptance-view";

async function InviteTokenContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteAcceptanceView token={token} />;
}

export default function InviteAcceptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading invitation…
        </div>
      }
    >
      <InviteTokenContent params={params} />
    </Suspense>
  );
}

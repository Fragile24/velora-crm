import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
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
        <LocalizedFallback
          en="Loading invitation…"
          vi="Đang tải lời mời…"
          className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500"
        />
      }
    >
      <InviteTokenContent params={params} />
    </Suspense>
  );
}

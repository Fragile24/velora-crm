import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { SignInView } from "@/features/auth/components/sign-in-view";

type SignInSearchParams = {
  email?: string;
  reason?: string;
  notice?: string;
  error?: string;
  redirect?: string;
  tenant?: string;
};

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<SignInSearchParams>;
}) {
  const params = await searchParams;
  return (
    <SignInView
      initialEmail={typeof params.email === "string" ? params.email : ""}
      reason={typeof params.reason === "string" ? params.reason : undefined}
      notice={typeof params.notice === "string" ? params.notice : undefined}
      error={typeof params.error === "string" ? params.error : undefined}
      redirectPath={typeof params.redirect === "string" ? params.redirect : undefined}
      tenantTarget={typeof params.tenant === "string" ? params.tenant : undefined}
    />
  );
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<SignInSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing sign in…"
          vi="Đang chuẩn bị trang đăng nhập…"
          className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] text-sm text-slate-500"
        />
      }
    >
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

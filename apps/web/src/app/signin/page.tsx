import { Suspense } from "react";
import { SignInView } from "@/features/auth/components/sign-in-view";

type SignInSearchParams = {
  email?: string;
  reason?: string;
  notice?: string;
  error?: string;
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
        <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] text-sm text-slate-500">
          Preparing sign in…
        </div>
      }
    >
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

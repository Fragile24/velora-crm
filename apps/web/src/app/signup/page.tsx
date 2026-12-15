import { Suspense } from "react";
import { LocalizedFallback } from "@/components/crm/localized-fallback";
import { SignUpView } from "@/features/auth/components/sign-up-view";

type SignUpSearchParams = {
  email?: string;
};

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<SignUpSearchParams>;
}) {
  const params = await searchParams;
  return (
    <SignUpView
      initialEmail={typeof params.email === "string" ? params.email : ""}
    />
  );
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<SignUpSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <LocalizedFallback
          en="Preparing sign up…"
          vi="Đang chuẩn bị trang đăng ký…"
          className="flex min-h-dvh items-center justify-center bg-[var(--surface-canvas)] text-sm text-slate-500"
        />
      }
    >
      <SignUpContent searchParams={searchParams} />
    </Suspense>
  );
}

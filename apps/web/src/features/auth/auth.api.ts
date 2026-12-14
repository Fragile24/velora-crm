import { API_BASE_URL, apiFetch } from "@/lib/api-client";
import type {
  AuthSessionResponse,
  OAuthProvider,
  OAuthProviderAvailability,
  SignInResponse,
  SignUpPayload,
} from "./auth.types";

export function signUpRequest(payload: SignUpPayload) {
  return apiFetch<SignInResponse>("/api/auth/sign-up", {
    method: "POST",
    body: payload,
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function signInRequest(payload: {
  email: string;
  password: string;
  tenantSlug?: string;
}) {
  return apiFetch<SignInResponse>("/api/auth/sign-in", {
    method: "POST",
    body: payload,
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function fetchAuthSession() {
  return apiFetch<AuthSessionResponse>("/api/auth/session", {
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function signOutRequest() {
  return apiFetch<{ signedOut: boolean }>("/api/auth/sign-out", {
    method: "POST",
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function fetchOAuthProviders() {
  return apiFetch<OAuthProviderAvailability>("/api/auth/oauth/providers", {
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function getOAuthStartUrl(
  provider: OAuthProvider,
  tenantSlug?: string,
  redirectPath = "/",
): string {
  const url = new URL(`/api/auth/oauth/${provider}/start`, API_BASE_URL);
  if (tenantSlug) url.searchParams.set("tenantSlug", tenantSlug);
  url.searchParams.set("redirect", redirectPath);
  return url.toString();
}

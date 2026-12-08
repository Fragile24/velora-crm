import { apiFetch } from "@/lib/api-client";
import type { AccountProfile } from "./account.types";

export function fetchAccountProfile(tenantSlug: string) {
  return apiFetch<AccountProfile>("/api/account", { tenantSlug });
}

export function updateAccountProfile(
  tenantSlug: string,
  payload: {
    name?: string;
    avatarUrl?: string | null;
    jobTitle?: string | null;
    department?: string | null;
    preferredLocale?: string | null;
  },
) {
  return apiFetch<AccountProfile>("/api/account", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function completeAccountOnboarding(tenantSlug: string) {
  return apiFetch<{ completedAt: string }>("/api/account/onboarding", {
    method: "POST",
    tenantSlug,
  });
}

export function changeAccountPassword(
  tenantSlug: string,
  payload: { currentPassword: string; newPassword: string },
) {
  return apiFetch<{ changed: boolean }>("/api/account/password", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

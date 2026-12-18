import { apiFetch } from "@/lib/api-client";

export interface ContactSupportPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  workspace?: string;
}

export interface ContactSupportResponse {
  sent: boolean;
  supportEmail: string;
}

export function sendSupportMessage(payload: ContactSupportPayload) {
  return apiFetch<ContactSupportResponse>("/api/support/contact", {
    method: "POST",
    body: payload,
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

import type { Metadata } from "next";
import { LegalPageShell } from "@/features/legal/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Privacy & Personal Data Protection Policy — Velora CRM",
  description:
    "How Velora CRM processes and protects personal data under Vietnam's Law on Personal Data Protection.",
};

export default function PrivacyPolicyPage() {
  return <LegalPageShell docKey="privacy" />;
}

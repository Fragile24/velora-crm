import type { Metadata } from "next";
import { LegalPageShell } from "@/features/legal/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Terms of Service — Velora CRM",
  description: "Terms governing access to and use of Velora CRM.",
};

export default function TermsOfServicePage() {
  return <LegalPageShell docKey="terms" />;
}

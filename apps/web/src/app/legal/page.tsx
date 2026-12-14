import type { Metadata } from "next";
import { LegalPageShell } from "@/features/legal/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Legal Notice & Data Processing Terms — Velora CRM",
  description:
    "Business identification disclosures and B2B data processing terms for Velora CRM.",
};

export default function LegalNoticePage() {
  return <LegalPageShell docKey="notice" />;
}

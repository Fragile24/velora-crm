import type { Metadata } from "next";
import { LegalPageShell } from "@/features/legal/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Payment, Delivery, Cancellation & Refund Policy — Velora CRM",
  description:
    "Subscription pricing, payment methods, digital provisioning, electronic invoices, and refund terms for Velora CRM.",
};

export default function BillingPolicyPage() {
  return <LegalPageShell docKey="billing" />;
}

export interface LegalEntityConfig {
  brandName: string;
  entityName: string;
  taxCode: string;
  legalRepresentative: string;
  address: string;
  phone: string;
  legalEmail: string;
  dpoEmail: string;
  moitUrl: string | null;
  effectiveDate: string;
}

function readPublicEnv(key: string, fallback: string): string {
  const value = process.env[key]?.trim();
  return value ? value : fallback;
}

export const LEGAL_CONFIG: LegalEntityConfig = {
  brandName: "Velora CRM",
  entityName: readPublicEnv(
    "NEXT_PUBLIC_LEGAL_ENTITY_NAME",
    "[Company / Business Name — update before launch]",
  ),
  taxCode: readPublicEnv(
    "NEXT_PUBLIC_LEGAL_TAX_CODE",
    "[Enterprise / Tax Code (MST)]",
  ),
  legalRepresentative: readPublicEnv(
    "NEXT_PUBLIC_LEGAL_REPRESENTATIVE",
    "[Legal Representative Full Name]",
  ),
  address: readPublicEnv(
    "NEXT_PUBLIC_LEGAL_ADDRESS",
    "[Registered Head Office Address, Vietnam]",
  ),
  phone: readPublicEnv("NEXT_PUBLIC_LEGAL_PHONE", "[Support Phone Number]"),
  legalEmail: readPublicEnv("NEXT_PUBLIC_LEGAL_EMAIL", "legal@veloracrm.com"),
  dpoEmail: readPublicEnv("NEXT_PUBLIC_LEGAL_DPO_EMAIL", "privacy@veloracrm.com"),
  moitUrl: process.env.NEXT_PUBLIC_LEGAL_MOIT_URL?.trim() || null,
  effectiveDate: readPublicEnv(
    "NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE",
    "2026-12-10",
  ),
};

export interface LegalNavItem {
  href: string;
  labelEn: string;
  labelVi: string;
}

export const LEGAL_NAV_ITEMS: readonly LegalNavItem[] = [
  {
    href: "/legal",
    labelEn: "Legal notice & DPA",
    labelVi: "Thông tin pháp lý & DPA",
  },
  {
    href: "/legal/terms",
    labelEn: "Terms of service",
    labelVi: "Điều khoản sử dụng",
  },
  {
    href: "/legal/privacy",
    labelEn: "Privacy & data protection",
    labelVi: "Bảo vệ dữ liệu cá nhân",
  },
  {
    href: "/legal/billing-policy",
    labelEn: "Payment & refund policy",
    labelVi: "Thanh toán & hoàn tiền",
  },
];

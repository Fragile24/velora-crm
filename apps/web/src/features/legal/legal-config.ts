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

function readValue(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export const LEGAL_CONFIG: LegalEntityConfig = {
  brandName: "Velora CRM",
  entityName: readValue(
    process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME,
    "[Company / Business Name]",
  ),
  taxCode: readValue(
    process.env.NEXT_PUBLIC_LEGAL_TAX_CODE,
    "[Enterprise / Tax Code (MST)]",
  ),
  legalRepresentative: readValue(
    process.env.NEXT_PUBLIC_LEGAL_REPRESENTATIVE,
    "[Legal Representative Full Name]",
  ),
  address: readValue(
    process.env.NEXT_PUBLIC_LEGAL_ADDRESS,
    "[Registered Head Office Address, Vietnam]",
  ),
  phone: readValue(process.env.NEXT_PUBLIC_LEGAL_PHONE, "[Support Phone Number]"),
  legalEmail: readValue(
    process.env.NEXT_PUBLIC_LEGAL_EMAIL,
    "legal@veloracrm.com",
  ),
  dpoEmail: readValue(
    process.env.NEXT_PUBLIC_LEGAL_DPO_EMAIL,
    "privacy@veloracrm.com",
  ),
  moitUrl: process.env.NEXT_PUBLIC_LEGAL_MOIT_URL?.trim() || null,
  effectiveDate: readValue(
    process.env.NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE,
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

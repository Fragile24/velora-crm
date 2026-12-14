import type { LocaleCode } from "@/lib/i18n/locales";
import type { DocumentEntityType } from "./documents.types";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

export const DOCUMENT_ENTITY_OPTIONS: {
  value: DocumentEntityType;
  label: string;
}[] = [
  { value: "LEAD", label: "Lead" },
  { value: "CONTACT", label: "Contact" },
  { value: "ACCOUNT", label: "Account" },
  { value: "DEAL", label: "Deal" },
  { value: "CAMPAIGN", label: "Campaign" },
  { value: "ACTIVITY", label: "Activity" },
];

export const DOCUMENT_ENTITY_LABELS: Record<DocumentEntityType, string> = {
  LEAD: "Lead",
  CONTACT: "Contact",
  ACCOUNT: "Account",
  DEAL: "Deal",
  CAMPAIGN: "Campaign",
  ACTIVITY: "Activity",
};

const DOCUMENT_ENTITY_LABELS_VI: Record<DocumentEntityType, string> = {
  LEAD: "Khách hàng tiềm năng",
  CONTACT: "Liên hệ",
  ACCOUNT: "Tổ chức",
  DEAL: "Cơ hội",
  CAMPAIGN: "Chiến dịch",
  ACTIVITY: "Hoạt động",
};

export function getDocumentEntityLabel(
  entityType: DocumentEntityType,
  locale: LocaleCode = "en",
): string {
  return locale === "vi"
    ? DOCUMENT_ENTITY_LABELS_VI[entityType]
    : DOCUMENT_ENTITY_LABELS[entityType];
}

export function getDocumentEntityOptions(
  locale: LocaleCode = "en",
): { value: DocumentEntityType; label: string }[] {
  return DOCUMENT_ENTITY_OPTIONS.map((option) => ({
    value: option.value,
    label: getDocumentEntityLabel(option.value, locale),
  }));
}

export function formatDocumentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDocumentEntityHref(
  entityType: DocumentEntityType,
  entityId: string,
): string | null {
  switch (entityType) {
    case "LEAD":
      return `/leads/${entityId}`;
    case "CONTACT":
      return `/contacts/${entityId}`;
    case "ACCOUNT":
      return `/accounts/${entityId}`;
    case "DEAL":
      return `/deals/${entityId}`;
    case "CAMPAIGN":
      return `/campaigns/${entityId}`;
    default:
      return null;
  }
}

import type {
  ContactFilters,
  ContactFormValues,
  ContactRecord,
  ContactStatus,
} from "./contacts.types";

export const CONTACT_STATUS_OPTIONS: {
  value: ContactStatus;
  label: string;
}[] = [
  { value: "LEAD", label: "Lead" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

export const DEPARTMENT_OPTIONS = [
  "Sales",
  "Marketing",
  "Engineering",
  "Product",
  "Finance",
  "Operations",
  "Human Resources",
  "Customer Support",
  "Legal",
  "Procurement",
  "Other",
];

export const EXPORT_COLUMNS = [
  { key: "ownerName", label: "Contact Owner" },
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "accountName", label: "Account" },
  { key: "title", label: "Title" },
  { key: "department", label: "Department" },
  { key: "email", label: "Email" },
  { key: "secondaryEmail", label: "Secondary Email" },
  { key: "phone", label: "Phone" },
  { key: "mobile", label: "Mobile" },
  { key: "fax", label: "Fax" },
  { key: "website", label: "Website" },
  { key: "status", label: "Contact Status" },
  { key: "emailOptOut", label: "Email Opt Out" },
  { key: "skypeId", label: "Skype ID" },
  { key: "twitter", label: "Twitter" },
  { key: "country", label: "Country / Region" },
  { key: "building", label: "Flat / House No. / Building" },
  { key: "street", label: "Street Address" },
  { key: "city", label: "City" },
  { key: "state", label: "State / Province" },
  { key: "zipCode", label: "Zip / Postal Code" },
  { key: "coordinates", label: "Coordinates" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
] as const;

export const CORE_EXPORT_COLUMN_KEYS = [
  "firstName",
  "lastName",
  "accountName",
  "title",
  "department",
  "email",
  "phone",
  "status",
  "emailOptOut",
  "ownerName",
  "city",
  "country",
];

export const EMPTY_CONTACT_FILTERS: ContactFilters = {
  search: "",
  status: [],
  ownerId: "",
  department: "",
  country: "",
  city: "",
  emailOptOut: "",
};

export const EMPTY_CONTACT_FORM: ContactFormValues = {
  ownerId: "",
  accountId: "",
  firstName: "",
  lastName: "",
  avatarUrl: "",
  email: "",
  secondaryEmail: "",
  phone: "",
  mobile: "",
  fax: "",
  website: "",
  title: "",
  department: "",
  status: "LEAD",
  emailOptOut: false,
  skypeId: "",
  twitter: "",
  country: "",
  building: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  coordinates: "",
  description: "",
};

export function contactToFormValues(contact: ContactRecord): ContactFormValues {
  return {
    ownerId: contact.ownerId ?? "",
    accountId: contact.accountId ?? "",
    firstName: contact.firstName,
    lastName: contact.lastName,
    avatarUrl: contact.avatarUrl ?? "",
    email: contact.email,
    secondaryEmail: contact.secondaryEmail ?? "",
    phone: contact.phone ?? "",
    mobile: contact.mobile ?? "",
    fax: contact.fax ?? "",
    website: contact.website ?? "",
    title: contact.title ?? "",
    department: contact.department ?? "",
    status: contact.status,
    emailOptOut: contact.emailOptOut,
    skypeId: contact.skypeId ?? "",
    twitter: contact.twitter ?? "",
    country: contact.country ?? "",
    building: contact.building ?? "",
    street: contact.street ?? "",
    city: contact.city ?? "",
    state: contact.state ?? "",
    zipCode: contact.zipCode ?? "",
    coordinates: contact.coordinates ?? "",
    description: contact.description ?? "",
  };
}

export function getStatusLabel(status: ContactStatus): string {
  return (
    CONTACT_STATUS_OPTIONS.find((item) => item.value === status)?.label ??
    status
  );
}

export const STATUS_BADGE_CLASSES: Record<ContactStatus, string> = {
  LEAD: "bg-blue-50 text-blue-700 border-blue-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  INACTIVE: "bg-slate-100 text-slate-700 border-slate-200",
};

export function countActiveFilters(filters: ContactFilters): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.status.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.department.trim()) count += 1;
  if (filters.country.trim()) count += 1;
  if (filters.city.trim()) count += 1;
  if (filters.emailOptOut !== "") count += 1;
  return count;
}

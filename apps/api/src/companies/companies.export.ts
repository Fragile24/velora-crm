import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import {
  COMPANY_EXPORT_COLUMN_KEYS,
  type CompanyExportColumnKey,
} from './companies.constants.js';
import type { CompanyResponseDto } from './dto/company-response.dto.js';

const COMPANY_EXPORT_COLUMN_MAP: Record<
  CompanyExportColumnKey,
  CsvColumn<CompanyResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (c) => c.id },
  ownerName: {
    key: 'ownerName',
    label: 'Company Owner',
    getValue: (c) => c.owner?.name ?? '',
  },
  name: { key: 'name', label: 'Company Name', getValue: (c) => c.name },
  domain: { key: 'domain', label: 'Domain', getValue: (c) => c.domain },
  type: { key: 'type', label: 'Type', getValue: (c) => c.type },
  industry: { key: 'industry', label: 'Industry', getValue: (c) => c.industry },
  email: { key: 'email', label: 'Email', getValue: (c) => c.email },
  phone: { key: 'phone', label: 'Phone', getValue: (c) => c.phone },
  fax: { key: 'fax', label: 'Fax', getValue: (c) => c.fax },
  website: { key: 'website', label: 'Website', getValue: (c) => c.website },
  noOfEmployees: {
    key: 'noOfEmployees',
    label: 'No. of Employees',
    getValue: (c) => c.noOfEmployees,
  },
  annualRevenue: {
    key: 'annualRevenue',
    label: 'Annual Revenue',
    getValue: (c) => c.annualRevenue,
  },
  country: {
    key: 'country',
    label: 'Country / Region',
    getValue: (c) => c.country,
  },
  building: {
    key: 'building',
    label: 'Flat / House No. / Building',
    getValue: (c) => c.building,
  },
  street: {
    key: 'street',
    label: 'Street Address',
    getValue: (c) => c.street,
  },
  city: { key: 'city', label: 'City', getValue: (c) => c.city },
  state: { key: 'state', label: 'State / Province', getValue: (c) => c.state },
  zipCode: {
    key: 'zipCode',
    label: 'Zip / Postal Code',
    getValue: (c) => c.zipCode,
  },
  coordinates: {
    key: 'coordinates',
    label: 'Coordinates',
    getValue: (c) => c.coordinates,
  },
  description: {
    key: 'description',
    label: 'Description',
    getValue: (c) => c.description,
  },
  contactCount: {
    key: 'contactCount',
    label: 'Contacts',
    getValue: (c) => c.contactCount,
  },
  dealCount: {
    key: 'dealCount',
    label: 'Deals',
    getValue: (c) => c.dealCount,
  },
  createdAt: {
    key: 'createdAt',
    label: 'Created At',
    getValue: (c) => c.createdAt.toISOString(),
  },
  updatedAt: {
    key: 'updatedAt',
    label: 'Updated At',
    getValue: (c) => c.updatedAt.toISOString(),
  },
};

export function resolveExportColumns(
  requested?: CompanyExportColumnKey[],
): CsvColumn<CompanyResponseDto>[] {
  const validKeys = (requested ?? []).filter(
    (key): key is CompanyExportColumnKey =>
      COMPANY_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys =
    validKeys.length > 0 ? validKeys : [...COMPANY_EXPORT_COLUMN_KEYS];
  return keys.map((key) => COMPANY_EXPORT_COLUMN_MAP[key]);
}

export function serializeCompaniesExport(
  companies: CompanyResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: CompanyExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const projected = companies.map((company) =>
      Object.fromEntries(columns.map((col) => [col.key, col.getValue(company)])),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-companies-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(companies, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-companies-${dateStamp}.csv`,
  };
}

import { BadRequestException } from '@nestjs/common';
import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import type { LeadResponseDto } from './dto/lead-response.dto.js';
import {
  LEAD_EXPORT_COLUMN_KEYS,
  type LeadExportColumnKey,
} from './leads.constants.js';

const LEAD_EXPORT_COLUMN_MAP: Record<
  LeadExportColumnKey,
  CsvColumn<LeadResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (l) => l.id },
  ownerName: {
    key: 'ownerName',
    label: 'Lead Owner',
    getValue: (l) => l.owner?.name ?? '',
  },
  firstName: {
    key: 'firstName',
    label: 'First Name',
    getValue: (l) => l.firstName,
  },
  lastName: {
    key: 'lastName',
    label: 'Last Name',
    getValue: (l) => l.lastName,
  },
  company: { key: 'company', label: 'Company', getValue: (l) => l.company },
  title: { key: 'title', label: 'Title', getValue: (l) => l.title },
  email: { key: 'email', label: 'Email', getValue: (l) => l.email },
  secondaryEmail: {
    key: 'secondaryEmail',
    label: 'Secondary Email',
    getValue: (l) => l.secondaryEmail,
  },
  phone: { key: 'phone', label: 'Phone', getValue: (l) => l.phone },
  mobile: { key: 'mobile', label: 'Mobile', getValue: (l) => l.mobile },
  fax: { key: 'fax', label: 'Fax', getValue: (l) => l.fax },
  website: { key: 'website', label: 'Website', getValue: (l) => l.website },
  leadSource: {
    key: 'leadSource',
    label: 'Lead Source',
    getValue: (l) => l.leadSource,
  },
  leadStatus: {
    key: 'leadStatus',
    label: 'Lead Status',
    getValue: (l) => l.leadStatus,
  },
  industry: { key: 'industry', label: 'Industry', getValue: (l) => l.industry },
  noOfEmployees: {
    key: 'noOfEmployees',
    label: 'No. of Employees',
    getValue: (l) => l.noOfEmployees,
  },
  annualRevenue: {
    key: 'annualRevenue',
    label: 'Annual Revenue',
    getValue: (l) => l.annualRevenue,
  },
  rating: { key: 'rating', label: 'Rating', getValue: (l) => l.rating },
  emailOptOut: {
    key: 'emailOptOut',
    label: 'Email Opt Out',
    getValue: (l) => (l.emailOptOut ? 'Yes' : 'No'),
  },
  skypeId: { key: 'skypeId', label: 'Skype ID', getValue: (l) => l.skypeId },
  twitter: { key: 'twitter', label: 'Twitter', getValue: (l) => l.twitter },
  country: {
    key: 'country',
    label: 'Country / Region',
    getValue: (l) => l.country,
  },
  building: {
    key: 'building',
    label: 'Flat / House No. / Building',
    getValue: (l) => l.building,
  },
  street: {
    key: 'street',
    label: 'Street Address',
    getValue: (l) => l.street,
  },
  city: { key: 'city', label: 'City', getValue: (l) => l.city },
  state: { key: 'state', label: 'State / Province', getValue: (l) => l.state },
  zipCode: {
    key: 'zipCode',
    label: 'Zip / Postal Code',
    getValue: (l) => l.zipCode,
  },
  coordinates: {
    key: 'coordinates',
    label: 'Coordinates',
    getValue: (l) => l.coordinates,
  },
  description: {
    key: 'description',
    label: 'Description',
    getValue: (l) => l.description,
  },
  createdAt: {
    key: 'createdAt',
    label: 'Created At',
    getValue: (l) => l.createdAt.toISOString(),
  },
  updatedAt: {
    key: 'updatedAt',
    label: 'Updated At',
    getValue: (l) => l.updatedAt.toISOString(),
  },
};

export function resolveExportColumns(
  requested?: LeadExportColumnKey[],
): CsvColumn<LeadResponseDto>[] {
  if (requested !== undefined && !Array.isArray(requested)) {
    throw new BadRequestException('columns must be an array');
  }
  const uniqueRequested = [...new Set(requested ?? [])];
  const validKeys = uniqueRequested.filter(
    (key): key is LeadExportColumnKey => LEAD_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys = validKeys.length > 0 ? validKeys : [...LEAD_EXPORT_COLUMN_KEYS];
  return keys.map((key) => LEAD_EXPORT_COLUMN_MAP[key]);
}

export function serializeLeadsExport(
  leads: LeadResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: LeadExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const projected = leads.map((lead) =>
      Object.fromEntries(columns.map((col) => [col.key, col.getValue(lead)])),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-leads-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(leads, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-leads-${dateStamp}.csv`,
  };
}

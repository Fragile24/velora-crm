import { BadRequestException } from '@nestjs/common';
import { buildCsv, type CsvColumn } from '../common/export/csv.util.js';
import type { ContactResponseDto } from './dto/contact-response.dto.js';
import {
  CONTACT_EXPORT_COLUMN_KEYS,
  type ContactExportColumnKey,
} from './contacts.constants.js';

const CONTACT_EXPORT_COLUMN_MAP: Record<
  ContactExportColumnKey,
  CsvColumn<ContactResponseDto>
> = {
  id: { key: 'id', label: 'ID', getValue: (c) => c.id },
  ownerName: {
    key: 'ownerName',
    label: 'Contact Owner',
    getValue: (c) => c.owner?.name ?? '',
  },
  firstName: {
    key: 'firstName',
    label: 'First Name',
    getValue: (c) => c.firstName,
  },
  lastName: {
    key: 'lastName',
    label: 'Last Name',
    getValue: (c) => c.lastName,
  },
  accountName: {
    key: 'accountName',
    label: 'Account',
    getValue: (c) => c.accountName,
  },
  title: { key: 'title', label: 'Title', getValue: (c) => c.title },
  department: {
    key: 'department',
    label: 'Department',
    getValue: (c) => c.department,
  },
  email: { key: 'email', label: 'Email', getValue: (c) => c.email },
  secondaryEmail: {
    key: 'secondaryEmail',
    label: 'Secondary Email',
    getValue: (c) => c.secondaryEmail,
  },
  phone: { key: 'phone', label: 'Phone', getValue: (c) => c.phone },
  mobile: { key: 'mobile', label: 'Mobile', getValue: (c) => c.mobile },
  fax: { key: 'fax', label: 'Fax', getValue: (c) => c.fax },
  website: { key: 'website', label: 'Website', getValue: (c) => c.website },
  status: { key: 'status', label: 'Contact Status', getValue: (c) => c.status },
  emailOptOut: {
    key: 'emailOptOut',
    label: 'Email Opt Out',
    getValue: (c) => (c.emailOptOut ? 'Yes' : 'No'),
  },
  skypeId: { key: 'skypeId', label: 'Skype ID', getValue: (c) => c.skypeId },
  twitter: { key: 'twitter', label: 'Twitter', getValue: (c) => c.twitter },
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
  requested?: ContactExportColumnKey[],
): CsvColumn<ContactResponseDto>[] {
  if (requested !== undefined && !Array.isArray(requested)) {
    throw new BadRequestException('columns must be an array');
  }
  const uniqueRequested = [...new Set(requested ?? [])];
  const validKeys = uniqueRequested.filter(
    (key): key is ContactExportColumnKey =>
      CONTACT_EXPORT_COLUMN_KEYS.includes(key),
  );
  const keys =
    validKeys.length > 0 ? validKeys : [...CONTACT_EXPORT_COLUMN_KEYS];
  return keys.map((key) => CONTACT_EXPORT_COLUMN_MAP[key]);
}

export function serializeContactsExport(
  contacts: ContactResponseDto[],
  format: 'csv' | 'json',
  requestedColumns?: ContactExportColumnKey[],
): { content: string; contentType: string; filename: string } {
  const columns = resolveExportColumns(requestedColumns);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const projected = contacts.map((contact) =>
      Object.fromEntries(
        columns.map((col) => [col.key, col.getValue(contact)]),
      ),
    );
    return {
      content: JSON.stringify(projected, null, 2),
      contentType: 'application/json; charset=utf-8',
      filename: `velora-contacts-${dateStamp}.json`,
    };
  }

  return {
    content: buildCsv(contacts, columns),
    contentType: 'text/csv; charset=utf-8',
    filename: `velora-contacts-${dateStamp}.csv`,
  };
}

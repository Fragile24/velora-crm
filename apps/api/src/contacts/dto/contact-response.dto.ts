import type {
  Company,
  Contact,
  ContactStatus,
} from '../../generated/prisma/client.js';

export interface ContactResponseDto {
  id: string;
  tenantId: string;
  companyId: string | null;
  companyName: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  title: string | null;
  status: ContactStatus;
  createdAt: Date;
  updatedAt: Date;
}

export function toContactResponse(
  contact: Contact & { company?: Pick<Company, 'id' | 'name'> | null },
): ContactResponseDto {
  return {
    id: contact.id,
    tenantId: contact.tenantId,
    companyId: contact.companyId,
    companyName: contact.company?.name ?? null,
    firstName: contact.firstName,
    lastName: contact.lastName,
    email: contact.email,
    phone: contact.phone,
    title: contact.title,
    status: contact.status,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

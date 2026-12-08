import type {
  Account,
  Contact,
  ContactStatus,
  User,
} from '../../generated/prisma/client.js';

export interface ContactOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface ContactAccountDto {
  id: string;
  name: string;
}

export interface ContactResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: ContactOwnerDto | null;
  accountId: string | null;
  account: ContactAccountDto | null;
  accountName: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  email: string;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  title: string | null;
  department: string | null;
  status: ContactStatus;
  emailOptOut: boolean;
  skypeId: string | null;
  twitter: string | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ContactWithRelations = Contact & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
  account?: Pick<Account, 'id' | 'name'> | null;
};

export interface MassEmailResponseDto {
  logId: string;
  recipientCount: number;
  skippedOptOutCount: number;
  skippedNoEmailCount: number;
  subject: string;
  sentAt: Date;
}

export function toContactResponse(
  contact: ContactWithRelations,
): ContactResponseDto {
  const fullName = [contact.firstName, contact.lastName]
    .filter(Boolean)
    .join(' ');
  return {
    id: contact.id,
    tenantId: contact.tenantId,
    ownerId: contact.ownerId,
    owner: contact.owner
      ? {
          id: contact.owner.id,
          name: contact.owner.name,
          email: contact.owner.email,
        }
      : null,
    accountId: contact.accountId,
    account: contact.account
      ? { id: contact.account.id, name: contact.account.name }
      : null,
    accountName: contact.account?.name ?? null,
    firstName: contact.firstName,
    lastName: contact.lastName,
    fullName,
    avatarUrl: contact.avatarUrl,
    email: contact.email,
    secondaryEmail: contact.secondaryEmail,
    phone: contact.phone,
    mobile: contact.mobile,
    fax: contact.fax,
    website: contact.website,
    title: contact.title,
    department: contact.department,
    status: contact.status,
    emailOptOut: contact.emailOptOut,
    skypeId: contact.skypeId,
    twitter: contact.twitter,
    country: contact.country,
    building: contact.building,
    street: contact.street,
    city: contact.city,
    state: contact.state,
    zipCode: contact.zipCode,
    coordinates: contact.coordinates,
    description: contact.description,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

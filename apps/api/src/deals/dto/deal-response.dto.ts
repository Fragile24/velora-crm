import type {
  Company,
  Contact,
  Deal,
  DealStage,
  User,
} from '../../generated/prisma/client.js';

export interface DealOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface DealCompanyDto {
  id: string;
  name: string;
}

export interface DealContactDto {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  title: string | null;
}

export interface DealResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: DealOwnerDto | null;
  companyId: string | null;
  company: DealCompanyDto | null;
  companyName: string | null;
  contactId: string | null;
  contact: DealContactDto | null;
  contactName: string | null;
  title: string;
  valueCents: number;
  value: number;
  currency: string;
  stage: DealStage;
  expectedCloseAt: Date | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type DealWithRelations = Deal & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
  company?: Pick<Company, 'id' | 'name'> | null;
  contact?: Pick<
    Contact,
    'id' | 'firstName' | 'lastName' | 'email' | 'title'
  > | null;
};

export function toDealResponse(deal: DealWithRelations): DealResponseDto {
  const contactFullName = deal.contact
    ? [deal.contact.firstName, deal.contact.lastName]
        .filter(Boolean)
        .join(' ')
    : null;

  return {
    id: deal.id,
    tenantId: deal.tenantId,
    ownerId: deal.ownerId,
    owner: deal.owner
      ? { id: deal.owner.id, name: deal.owner.name, email: deal.owner.email }
      : null,
    companyId: deal.companyId,
    company: deal.company
      ? { id: deal.company.id, name: deal.company.name }
      : null,
    companyName: deal.company?.name ?? null,
    contactId: deal.contactId,
    contact: deal.contact
      ? {
          id: deal.contact.id,
          firstName: deal.contact.firstName,
          lastName: deal.contact.lastName,
          fullName: contactFullName ?? '',
          email: deal.contact.email,
          title: deal.contact.title,
        }
      : null,
    contactName: contactFullName,
    title: deal.title,
    valueCents: deal.valueCents,
    value: deal.valueCents / 100,
    currency: deal.currency,
    stage: deal.stage,
    expectedCloseAt: deal.expectedCloseAt,
    description: deal.description,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

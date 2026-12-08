import type {
  Account,
  AccountType,
  User,
} from '../../generated/prisma/client.js';

export interface AccountOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface AccountResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: AccountOwnerDto | null;
  name: string;
  avatarUrl: string | null;
  domain: string | null;
  type: AccountType;
  industry: string | null;
  email: string | null;
  phone: string | null;
  fax: string | null;
  website: string | null;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
  contactCount: number;
  dealCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type AccountWithRelations = Account & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
  _count?: { contacts: number; deals: number };
};

export function toAccountResponse(
  account: AccountWithRelations,
): AccountResponseDto {
  return {
    id: account.id,
    tenantId: account.tenantId,
    ownerId: account.ownerId,
    owner: account.owner
      ? {
          id: account.owner.id,
          name: account.owner.name,
          email: account.owner.email,
        }
      : null,
    name: account.name,
    avatarUrl: account.avatarUrl,
    domain: account.domain,
    type: account.type,
    industry: account.industry,
    email: account.email,
    phone: account.phone,
    fax: account.fax,
    website: account.website,
    noOfEmployees: account.noOfEmployees,
    annualRevenue:
      account.annualRevenue !== null ? Number(account.annualRevenue) : null,
    country: account.country,
    building: account.building,
    street: account.street,
    city: account.city,
    state: account.state,
    zipCode: account.zipCode,
    coordinates: account.coordinates,
    description: account.description,
    contactCount: account._count?.contacts ?? 0,
    dealCount: account._count?.deals ?? 0,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

import type {
  Company,
  CompanyType,
  User,
} from '../../generated/prisma/client.js';

export interface CompanyOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface CompanyResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: CompanyOwnerDto | null;
  name: string;
  domain: string | null;
  type: CompanyType;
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

export type CompanyWithRelations = Company & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
  _count?: { contacts: number; deals: number };
};

export function toCompanyResponse(
  company: CompanyWithRelations,
): CompanyResponseDto {
  return {
    id: company.id,
    tenantId: company.tenantId,
    ownerId: company.ownerId,
    owner: company.owner
      ? {
          id: company.owner.id,
          name: company.owner.name,
          email: company.owner.email,
        }
      : null,
    name: company.name,
    domain: company.domain,
    type: company.type,
    industry: company.industry,
    email: company.email,
    phone: company.phone,
    fax: company.fax,
    website: company.website,
    noOfEmployees: company.noOfEmployees,
    annualRevenue:
      company.annualRevenue !== null ? Number(company.annualRevenue) : null,
    country: company.country,
    building: company.building,
    street: company.street,
    city: company.city,
    state: company.state,
    zipCode: company.zipCode,
    coordinates: company.coordinates,
    description: company.description,
    contactCount: company._count?.contacts ?? 0,
    dealCount: company._count?.deals ?? 0,
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };
}

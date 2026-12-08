import type { CompanyType } from '../../generated/prisma/client.js';

export interface CreateCompanyDto {
  ownerId?: string | null;
  name: string;
  domain?: string | null;
  type?: CompanyType;
  industry?: string | null;
  email?: string | null;
  phone?: string | null;
  fax?: string | null;
  website?: string | null;
  noOfEmployees?: number | null;
  annualRevenue?: number | null;
  country?: string | null;
  building?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  coordinates?: string | null;
  description?: string | null;
}

export type UpdateCompanyDto = Partial<CreateCompanyDto>;

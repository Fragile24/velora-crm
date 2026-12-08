import type { Company } from '../../generated/prisma/client.js';

export interface CompanyResponseDto {
  id: string;
  tenantId: string;
  name: string;
  domain: string | null;
  industry: string | null;
  website: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toCompanyResponse(company: Company): CompanyResponseDto {
  return {
    id: company.id,
    tenantId: company.tenantId,
    name: company.name,
    domain: company.domain,
    industry: company.industry,
    website: company.website,
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };
}

import type { AccountType } from '../../generated/prisma/client.js';

export interface CreateAccountDto {
  ownerId?: string | null;
  name: string;
  avatarUrl?: string | null;
  domain?: string | null;
  type?: AccountType;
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

export type UpdateAccountDto = Partial<CreateAccountDto>;

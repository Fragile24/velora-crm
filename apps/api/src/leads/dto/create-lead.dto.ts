import type {
  LeadRating,
  LeadSource,
  LeadStatus,
} from '../../generated/prisma/client.js';

export interface CreateLeadDto {
  ownerId?: string | null;
  firstName?: string | null;
  lastName: string;
  company: string;
  avatarUrl?: string | null;
  title?: string | null;
  email?: string | null;
  secondaryEmail?: string | null;
  phone?: string | null;
  mobile?: string | null;
  fax?: string | null;
  website?: string | null;
  leadSource?: LeadSource | null;
  leadStatus?: LeadStatus;
  industry?: string | null;
  noOfEmployees?: number | null;
  annualRevenue?: number | null;
  rating?: LeadRating | null;
  emailOptOut?: boolean;
  skypeId?: string | null;
  twitter?: string | null;
  country?: string | null;
  building?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  coordinates?: string | null;
  description?: string | null;
}

export type UpdateLeadDto = Partial<CreateLeadDto>;

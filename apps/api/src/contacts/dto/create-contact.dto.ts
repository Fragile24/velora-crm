import type { ContactStatus } from '../../generated/prisma/client.js';

export interface CreateContactDto {
  ownerId?: string | null;
  accountId?: string | null;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  email: string;
  secondaryEmail?: string | null;
  phone?: string | null;
  mobile?: string | null;
  fax?: string | null;
  website?: string | null;
  title?: string | null;
  department?: string | null;
  status?: ContactStatus;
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

export type UpdateContactDto = Partial<CreateContactDto>;

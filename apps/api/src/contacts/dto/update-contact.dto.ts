import type { ContactStatus } from '../../generated/prisma/client.js';

export interface UpdateContactDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  title?: string | null;
  status?: ContactStatus;
  companyId?: string | null;
}

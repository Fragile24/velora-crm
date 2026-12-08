import type { ContactStatus } from '../../generated/prisma/client.js';

export interface CreateContactDto {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
  status?: ContactStatus;
  companyId?: string;
}

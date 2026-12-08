import type {
  Lead,
  LeadRating,
  LeadSource,
  LeadStatus,
  User,
} from '../../generated/prisma/client.js';

export interface LeadOwnerDto {
  id: string;
  name: string;
  email: string;
}

export interface LeadResponseDto {
  id: string;
  tenantId: string;
  ownerId: string | null;
  owner: LeadOwnerDto | null;
  firstName: string | null;
  lastName: string;
  fullName: string;
  company: string;
  avatarUrl: string | null;
  title: string | null;
  email: string | null;
  secondaryEmail: string | null;
  phone: string | null;
  mobile: string | null;
  fax: string | null;
  website: string | null;
  leadSource: LeadSource | null;
  leadStatus: LeadStatus;
  industry: string | null;
  noOfEmployees: number | null;
  annualRevenue: number | null;
  rating: LeadRating | null;
  emailOptOut: boolean;
  skypeId: string | null;
  twitter: string | null;
  country: string | null;
  building: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  coordinates: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type LeadWithOwner = Lead & {
  owner?: Pick<User, 'id' | 'name' | 'email'> | null;
};

export interface MassEmailResponseDto {
  logId: string;
  recipientCount: number;
  skippedOptOutCount: number;
  skippedNoEmailCount: number;
  subject: string;
  sentAt: Date;
}

export function toLeadResponse(lead: LeadWithOwner): LeadResponseDto {
  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(' ');
  return {
    id: lead.id,
    tenantId: lead.tenantId,
    ownerId: lead.ownerId,
    owner: lead.owner
      ? { id: lead.owner.id, name: lead.owner.name, email: lead.owner.email }
      : null,
    firstName: lead.firstName,
    lastName: lead.lastName,
    fullName,
    company: lead.company,
    avatarUrl: lead.avatarUrl,
    title: lead.title,
    email: lead.email,
    secondaryEmail: lead.secondaryEmail,
    phone: lead.phone,
    mobile: lead.mobile,
    fax: lead.fax,
    website: lead.website,
    leadSource: lead.leadSource,
    leadStatus: lead.leadStatus,
    industry: lead.industry,
    noOfEmployees: lead.noOfEmployees,
    annualRevenue:
      lead.annualRevenue !== null ? Number(lead.annualRevenue) : null,
    rating: lead.rating,
    emailOptOut: lead.emailOptOut,
    skypeId: lead.skypeId,
    twitter: lead.twitter,
    country: lead.country,
    building: lead.building,
    street: lead.street,
    city: lead.city,
    state: lead.state,
    zipCode: lead.zipCode,
    coordinates: lead.coordinates,
    description: lead.description,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

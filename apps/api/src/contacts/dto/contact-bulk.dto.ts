import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  ContactExportColumnKey,
  ContactMassUpdatableField,
  ContactSortField,
} from '../contacts.constants.js';
import type { ContactFilterParams } from './contact-query.dto.js';

export interface BulkContactTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateContactsDto extends BulkContactTargetDto {
  field: ContactMassUpdatableField;
  value: string | boolean | null;
}

export type MassDeleteContactsDto = BulkContactTargetDto;

export interface MassEmailContactsDto extends BulkContactTargetDto {
  subject: string;
  body: string;
  sentById?: string;
}

export interface ExportContactsDto extends BulkContactTargetDto {
  format: 'csv' | 'json';
  columns?: ContactExportColumnKey[];
  sortBy?: ContactSortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: ContactFilterParams;
}

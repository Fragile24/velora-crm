import type { SortOrder } from '../../common/pagination/pagination.util.js';
import type {
  CampaignExportColumnKey,
  CampaignMassUpdatableField,
  CampaignSortField,
} from '../campaigns.constants.js';
import type { CampaignFilterParams } from './campaign-query.dto.js';

export interface BulkCampaignTargetDto {
  ids?: string[];
  selectAllMatching?: boolean;
  filters?: Record<string, string | string[] | boolean | number | undefined>;
}

export interface MassUpdateCampaignsDto extends BulkCampaignTargetDto {
  field: CampaignMassUpdatableField;
  value: string | null;
}

export type MassDeleteCampaignsDto = BulkCampaignTargetDto;

export interface ExportCampaignsDto extends BulkCampaignTargetDto {
  format: 'csv' | 'json';
  columns?: CampaignExportColumnKey[];
  sortBy?: CampaignSortField;
  sortOrder?: SortOrder;
}

export interface ResolvedBulkTarget {
  ids?: string[];
  filters?: CampaignFilterParams;
}

import type { AuditTargetType } from '../../generated/prisma/client.js';

export interface AuditLogResponseDto {
  id: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string | null;
  targetLabel: string | null;
  metadata: Record<string, unknown> | null;
  actor: {
    id: string;
    name: string;
    email: string;
  } | null;
  createdAt: Date;
}

export interface AuditLogListResponseDto {
  items: AuditLogResponseDto[];
  total: number;
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

interface RoleSecurityRow {
  current_user: string;
  rolsuper: boolean;
  rolbypassrls: boolean;
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getHealth() {
    let database: 'connected' | 'disconnected' = 'disconnected';
    let rlsEnforced: boolean | null = null;

    try {
      const rows = await this.prisma.$queryRaw<RoleSecurityRow[]>`
        SELECT current_user, r.rolsuper, r.rolbypassrls
        FROM pg_roles r
        WHERE r.rolname = current_user
      `;
      database = 'connected';
      const role = rows[0];
      if (role) {
        rlsEnforced = !role.rolsuper && !role.rolbypassrls;
      }
    } catch {
      database = 'disconnected';
    }

    return {
      service: 'velora-crm-api',
      status:
        database === 'connected' && rlsEnforced === true ? 'ok' : 'degraded',
      tenancy: 'row-level-isolation',
      database,
      rlsEnforced,
      timestamp: new Date().toISOString(),
    };
  }
}

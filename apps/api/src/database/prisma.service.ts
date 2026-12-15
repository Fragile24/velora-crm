import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: pg.Pool;

  constructor() {
    const isProduction = process.env.NODE_ENV === 'production';
    const connectionString = process.env.DATABASE_URL?.trim();
    if (isProduction && !connectionString) {
      throw new Error(
        'DATABASE_URL environment variable is required in production',
      );
    }
    const pool = new pg.Pool({
      connectionString:
        connectionString ||
        'postgresql://velora_app:velora_app_pass@localhost:5432/velora_crm?schema=public',
    });
    const adapter = new PrismaPg(pool);
    super({ adapter });
    this.pool = pool;
    this.pool.on('error', (error) => {
      this.logger.error('Unexpected PostgreSQL pool error', error.stack);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    await this.pool.end();
  }
}

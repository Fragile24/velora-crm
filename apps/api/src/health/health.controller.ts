import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import { HealthService } from './health.service.js';

@PublicTenant()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async getHealth(@Res({ passthrough: true }) res?: Response) {
    const result = await this.healthService.getHealth();
    if (result.database !== 'connected' || result.status !== 'ok') {
      res?.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return result;
  }
}

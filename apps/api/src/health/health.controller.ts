import { Controller, Get } from '@nestjs/common';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import { HealthService } from './health.service.js';

@PublicTenant()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth() {
    return this.healthService.getHealth();
  }
}

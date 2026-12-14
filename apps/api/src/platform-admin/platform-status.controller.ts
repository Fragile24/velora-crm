import { Controller, Get, Header } from '@nestjs/common';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import { PlatformLaunchService } from './platform-launch.service.js';

@PublicTenant()
@Controller('platform-status')
export class PlatformStatusController {
  constructor(private readonly launchService: PlatformLaunchService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  getStatus() {
    return this.launchService.getPublicStatus();
  }
}

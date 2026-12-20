import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { SkipPermissions } from '../rbac/require-permissions.decorator.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import type { ContactSupportDto } from './dto/contact-support.dto.js';
import { getSupportEmail } from './support.constants.js';
import { SupportService } from './support.service.js';

@PublicTenant()
@SkipPermissions()
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('contact-info')
  @Header('Cache-Control', 'no-store')
  getContactInfo() {
    return { supportEmail: getSupportEmail() };
  }

  @Post('contact')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 5, windowMs: 10 * 60_000, keyPrefix: 'support:contact' })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  contact(@Body() body: ContactSupportDto) {
    return this.supportService.sendContactMessage(body);
  }
}

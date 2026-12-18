import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import type { AcceptInvitationDto } from './dto/invitation.dto.js';
import { OrganizationInvitationsService } from './organization-invitations.service.js';

@Controller('invitations')
@PublicTenant()
export class PublicInvitationsController {
  constructor(
    private readonly invitationsService: OrganizationInvitationsService,
  ) {}

  @Get(':token')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 30, windowMs: 60_000, keyPrefix: 'invitations:get' })
  getInvitation(@Param('token') token: string, @Req() request: Request) {
    return this.invitationsService.getPublicInvitation(token, request.headers);
  }

  @Post(':token/accept')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, windowMs: 60_000, keyPrefix: 'invitations:accept' })
  @HttpCode(200)
  acceptInvitation(
    @Param('token') token: string,
    @Body() body: AcceptInvitationDto,
    @Req() request: Request,
  ) {
    return this.invitationsService.acceptInvitation(
      token,
      body && typeof body === 'object' && !Array.isArray(body)
        ? body
        : ({} as AcceptInvitationDto),
      request.headers,
    );
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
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
  getInvitation(@Param('token') token: string, @Req() request: Request) {
    return this.invitationsService.getPublicInvitation(token, request.headers);
  }

  @Post(':token/accept')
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

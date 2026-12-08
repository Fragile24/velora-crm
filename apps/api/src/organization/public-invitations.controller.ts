import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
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
  getInvitation(@Param('token') token: string) {
    return this.invitationsService.getPublicInvitation(token);
  }

  @Post(':token/accept')
  @HttpCode(200)
  acceptInvitation(
    @Param('token') token: string,
    @Body() body: AcceptInvitationDto,
  ) {
    return this.invitationsService.acceptInvitation(token, body ?? {});
  }
}

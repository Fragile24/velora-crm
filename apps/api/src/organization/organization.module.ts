import { Module } from '@nestjs/common';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { OrganizationController } from './organization.controller.js';
import { OrganizationInvitationsService } from './organization-invitations.service.js';
import { OrganizationMembersService } from './organization-members.service.js';
import { OrganizationRepository } from './organization.repository.js';
import { OrganizationRolesService } from './organization-roles.service.js';
import { OrganizationSettingsService } from './organization-settings.service.js';
import { PublicInvitationsController } from './public-invitations.controller.js';

@Module({
  controllers: [OrganizationController, PublicInvitationsController],
  providers: [
    RateLimitGuard,
    OrganizationRepository,
    OrganizationSettingsService,
    OrganizationMembersService,
    OrganizationInvitationsService,
    OrganizationRolesService,
  ],
  exports: [
    OrganizationSettingsService,
    OrganizationMembersService,
    OrganizationInvitationsService,
    OrganizationRolesService,
  ],
})
export class OrganizationModule {}

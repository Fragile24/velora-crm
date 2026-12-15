import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePlanFeature } from '../billing/require-plan-feature.decorator.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import {
  RequirePermissions,
  SkipPermissions,
} from '../rbac/require-permissions.decorator.js';
import { CurrentTenant } from '../tenancy/current-tenant.decorator.js';
import type {
  ActiveActor,
  ActiveTenant,
} from '../tenancy/tenant-context.service.js';
import type {
  BulkCreateInvitationsDto,
  CreateInvitationDto,
} from './dto/invitation.dto.js';
import type {
  CreateMemberAccountDto,
  TransferOwnershipDto,
  UpdateMemberDto,
} from './dto/member.dto.js';
import type {
  UpdateOrganizationSettingsDto,
  UpdateUserPreferencesDto,
} from './dto/organization-settings.dto.js';
import type { CreateRoleDto, UpdateRoleDto } from './dto/role.dto.js';
import { OrganizationInvitationsService } from './organization-invitations.service.js';
import { OrganizationMembersService } from './organization-members.service.js';
import { OrganizationRolesService } from './organization-roles.service.js';
import { OrganizationSettingsService } from './organization-settings.service.js';

@Controller('organization')
export class OrganizationController {
  constructor(
    private readonly settingsService: OrganizationSettingsService,
    private readonly membersService: OrganizationMembersService,
    private readonly invitationsService: OrganizationInvitationsService,
    private readonly rolesService: OrganizationRolesService,
  ) {}

  @Get('me')
  @SkipPermissions()
  getMe(@CurrentActor() actor: ActiveActor) {
    return this.membersService.getCurrentActor(actor);
  }

  @Patch('me/preferences')
  @SkipPermissions()
  updateMyPreferences(
    @CurrentActor() actor: ActiveActor,
    @Body() body: UpdateUserPreferencesDto,
  ) {
    return this.settingsService.updateMyPreferences(actor, body);
  }

  @Get('settings')
  @RequirePermissions(PERMISSIONS.ORGANIZATION_READ)
  getSettings(@CurrentTenant() tenant: ActiveTenant) {
    return this.settingsService.getSettings(tenant.tenantId);
  }

  @Patch('settings')
  @RequirePermissions(PERMISSIONS.ORGANIZATION_UPDATE)
  updateSettings(
    @CurrentTenant() tenant: ActiveTenant,
    @CurrentActor() actor: ActiveActor,
    @Body() body: UpdateOrganizationSettingsDto,
  ) {
    return this.settingsService.updateSettings(tenant.tenantId, body, actor);
  }

  @Get('members')
  @RequirePermissions(PERMISSIONS.MEMBERS_READ)
  listMembers(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('role') role?: string,
  ) {
    return this.membersService.listMembers({ search, status, role });
  }

  @Post('members')
  @RequirePermissions(PERMISSIONS.MEMBERS_UPDATE)
  createMemberAccount(
    @Body() body: CreateMemberAccountDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.membersService.createMemberAccount(body, actor);
  }

  @Post('members/transfer-ownership')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.MEMBERS_UPDATE)
  transferOwnership(
    @CurrentActor() actor: ActiveActor,
    @Body() body: TransferOwnershipDto,
  ) {
    return this.membersService.transferOwnership(body, actor);
  }

  @Patch('members/:id')
  @RequirePermissions(PERMISSIONS.MEMBERS_UPDATE)
  updateMember(
    @Param('id') id: string,
    @Body() body: UpdateMemberDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.membersService.updateMember(id, body, actor);
  }

  @Delete('members/:id')
  @RequirePermissions(PERMISSIONS.MEMBERS_REMOVE)
  removeMember(@Param('id') id: string, @CurrentActor() actor: ActiveActor) {
    return this.membersService.removeMember(id, actor);
  }

  @Get('invitations')
  @RequirePermissions(PERMISSIONS.INVITATIONS_READ)
  listInvitations(
    @CurrentActor() actor: ActiveActor,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.invitationsService.listInvitations({ status, search }, actor);
  }

  @Post('invitations/bulk')
  @RequirePermissions(PERMISSIONS.INVITATIONS_CREATE)
  bulkCreateInvitations(
    @Body() body: BulkCreateInvitationsDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.invitationsService.bulkCreateInvitations(body, actor);
  }

  @Post('invitations')
  @RequirePermissions(PERMISSIONS.INVITATIONS_CREATE)
  createInvitation(
    @Body() body: CreateInvitationDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.invitationsService.createInvitation(body, actor);
  }

  @Post('invitations/:id/resend')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.INVITATIONS_CREATE)
  resendInvitation(
    @Param('id') id: string,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.invitationsService.resendInvitation(id, actor);
  }

  @Post('invitations/:id/revoke')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.INVITATIONS_REVOKE)
  revokeInvitation(
    @Param('id') id: string,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.invitationsService.revokeInvitation(id, actor);
  }

  @Get('roles')
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  listRoles() {
    return this.rolesService.listRoles();
  }

  @Post('roles')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  @RequirePlanFeature('customRoles')
  createRole(@Body() body: CreateRoleDto, @CurrentActor() actor: ActiveActor) {
    return this.rolesService.createRole(body, actor);
  }

  @Patch('roles/:id')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  @RequirePlanFeature('customRoles')
  updateRole(
    @Param('id') id: string,
    @Body() body: UpdateRoleDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.rolesService.updateRole(id, body, actor);
  }

  @Delete('roles/:id')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  @RequirePlanFeature('customRoles')
  deleteRole(@Param('id') id: string, @CurrentActor() actor: ActiveActor) {
    return this.rolesService.deleteRole(id, actor);
  }

  @Get('audit-logs')
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  @RequirePlanFeature('auditLogs')
  listAuditLogs(
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    return this.settingsService.listAuditLogs({ action, limit });
  }
}

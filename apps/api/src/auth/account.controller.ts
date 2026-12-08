import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { SkipPermissions } from '../rbac/require-permissions.decorator.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { AccountService } from './account.service.js';
import type { ChangePasswordDto } from './dto/auth.dto.js';
import type { UpdateAccountDto } from './dto/account.dto.js';

@SkipPermissions()
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  getProfile(@CurrentActor() actor: ActiveActor) {
    return this.accountService.getProfile(actor);
  }

  @Patch()
  updateProfile(
    @CurrentActor() actor: ActiveActor,
    @Body() body: UpdateAccountDto,
  ) {
    return this.accountService.updateProfile(actor, body);
  }

  @Post('onboarding')
  @HttpCode(200)
  completeOnboarding(@CurrentActor() actor: ActiveActor) {
    return this.accountService.completeOnboarding(actor);
  }

  @Post('password')
  @HttpCode(200)
  changePassword(
    @CurrentActor() actor: ActiveActor,
    @Body() body: ChangePasswordDto,
  ) {
    return this.accountService.changePassword(actor, body);
  }
}

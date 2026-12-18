import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { SkipPermissions } from '../rbac/require-permissions.decorator.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { AccountService } from './account.service.js';
import { setSessionCookie } from './cookies.util.js';
import type { ChangePasswordDto } from './dto/auth.dto.js';
import type { UpdateAccountDto } from './dto/account.dto.js';
import { describeDevice, getClientIp } from './session.util.js';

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
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, windowMs: 60_000, keyPrefix: 'account:password' })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async changePassword(
    @CurrentActor() actor: ActiveActor,
    @Body() body: ChangePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawUa = request.headers['user-agent'];
    const userAgent =
      (Array.isArray(rawUa) ? rawUa[0] : rawUa)?.slice(0, 500) ?? null;
    const result = await this.accountService.changePassword(actor, body, {
      ipAddress: getClientIp(request.headers, request.ip),
      userAgent,
      deviceLabel: describeDevice(userAgent),
    });
    if (result.rotatedToken) {
      setSessionCookie(response, result.rotatedToken);
    }
    return { changed: result.changed };
  }
}

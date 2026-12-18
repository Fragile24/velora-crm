import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import { readSessionToken } from '../auth/session.util.js';
import { SessionService } from '../auth/session.service.js';
import { isBillingReviewer } from '../billing/billing.config.js';
import { isPlatformAdmin } from './platform-admin.config.js';

export const ALLOW_BILLING_REVIEWER_KEY = 'velora_allow_billing_reviewer';

export const AllowBillingReviewer = () =>
  SetMetadata(ALLOW_BILLING_REVIEWER_KEY, true);

export interface PlatformAdminRequest extends Request {
  platformAdmin?: AuthUserDto;
  platformAdminSessionId?: string;
}

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(
    private readonly sessionService: SessionService,
    @Optional() private readonly reflector?: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PlatformAdminRequest>();
    const token = readSessionToken(request.headers);
    if (!token) {
      throw new UnauthorizedException('Sign in required');
    }

    const resolved = await this.sessionService.resolveToken(token);
    const allowedBillingReviewer = Boolean(
      this.reflector?.getAllAndOverride<boolean>(ALLOW_BILLING_REVIEWER_KEY, [
        context.getHandler?.(),
        context.getClass?.(),
      ]),
    );
    if (
      !isPlatformAdmin(resolved.user.email) &&
      !(allowedBillingReviewer && isBillingReviewer(resolved.user.email))
    ) {
      throw new ForbiddenException('Platform administrator access is required');
    }

    request.platformAdmin = resolved.user;
    request.platformAdminSessionId = resolved.session.id;
    return true;
  }
}

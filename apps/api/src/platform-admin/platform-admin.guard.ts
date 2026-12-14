import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import { readSessionToken } from '../auth/session.util.js';
import { SessionService } from '../auth/session.service.js';
import { isPlatformAdmin } from './platform-admin.config.js';

export interface PlatformAdminRequest extends Request {
  platformAdmin?: AuthUserDto;
  platformAdminSessionId?: string;
}

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(private readonly sessionService: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PlatformAdminRequest>();
    const token = readSessionToken(request.headers);
    if (!token) {
      throw new UnauthorizedException('Sign in required');
    }

    const resolved = await this.sessionService.resolveToken(token);
    if (!isPlatformAdmin(resolved.user.email)) {
      throw new ForbiddenException('Platform administrator access is required');
    }

    request.platformAdmin = resolved.user;
    request.platformAdminSessionId = resolved.session.id;
    return true;
  }
}

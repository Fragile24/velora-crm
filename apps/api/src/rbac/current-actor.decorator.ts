import {
  createParamDecorator,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';

export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ActiveActor => {
    const request = ctx.switchToHttp().getRequest<TenantAwareRequest>();
    if (!request.actor) {
      throw new UnauthorizedException('Active organization member not resolved');
    }
    return request.actor;
  },
);

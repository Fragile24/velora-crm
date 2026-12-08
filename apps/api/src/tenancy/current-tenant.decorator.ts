import {
  createParamDecorator,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { ActiveTenant } from './tenant-context.service.js';

export interface TenantAwareRequest extends Request {
  tenant?: ActiveTenant;
}

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ActiveTenant => {
    const request = ctx.switchToHttp().getRequest<TenantAwareRequest>();
    if (!request.tenant) {
      throw new UnauthorizedException('Active tenant not resolved on request');
    }
    return request.tenant;
  },
);

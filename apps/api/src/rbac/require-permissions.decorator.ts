import { SetMetadata } from '@nestjs/common';
import type { Permission } from './permissions.constants.js';

export const REQUIRED_PERMISSIONS_KEY = 'velora:required_permissions';
export const SKIP_PERMISSIONS_KEY = 'velora:skip_permissions';

export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

export const SkipPermissions = () => SetMetadata(SKIP_PERMISSIONS_KEY, true);

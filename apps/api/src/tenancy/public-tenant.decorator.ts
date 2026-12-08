import { SetMetadata } from '@nestjs/common';

export const PUBLIC_TENANT_KEY = 'velora:public_tenant';

export const PublicTenant = () => SetMetadata(PUBLIC_TENANT_KEY, true);

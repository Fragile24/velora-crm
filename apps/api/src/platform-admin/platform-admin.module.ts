import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PlatformAdminController } from './platform-admin.controller.js';
import { PlatformAdminGuard } from './platform-admin.guard.js';
import { PlatformAdminService } from './platform-admin.service.js';
import { PlatformAdminUsersService } from './platform-admin-users.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PlatformAdminController],
  providers: [
    PlatformAdminGuard,
    PlatformAdminService,
    PlatformAdminUsersService,
  ],
  exports: [PlatformAdminService, PlatformAdminUsersService],
})
export class PlatformAdminModule {}

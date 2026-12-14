import { Global, Module } from '@nestjs/common';
import { PlatformLaunchService } from './platform-launch.service.js';
import { PlatformStatusController } from './platform-status.controller.js';

@Global()
@Module({
  controllers: [PlatformStatusController],
  providers: [PlatformLaunchService],
  exports: [PlatformLaunchService],
})
export class PlatformLaunchModule {}

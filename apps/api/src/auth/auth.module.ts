import { Global, Module } from '@nestjs/common';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { OAuthController } from './oauth.controller.js';
import { OAuthService } from './oauth.service.js';
import { SessionService } from './session.service.js';

@Global()
@Module({
  controllers: [AuthController, OAuthController, AccountController],
  providers: [
    AuthRepository,
    SessionService,
    AuthService,
    OAuthService,
    AccountService,
  ],
  exports: [AuthRepository, SessionService, AuthService, OAuthService],
})
export class AuthModule {}

import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RateLimit } from '../common/rate-limit/rate-limit.decorator.js';
import { RateLimitGuard } from '../common/rate-limit/rate-limit.guard.js';
import { PublicTenant } from '../tenancy/public-tenant.decorator.js';
import { AuthService } from './auth.service.js';
import { clearSessionCookie, setSessionCookie } from './cookies.util.js';
import type { SignInDto, SignUpDto } from './dto/auth.dto.js';
import {
  describeDevice,
  getClientIp,
  readSessionToken,
} from './session.util.js';

@PublicTenant()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, windowMs: 60_000, keyPrefix: 'auth:sign-up' })
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  async signUp(
    @Body() body: SignUpDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const userAgent = this.readUserAgent(request);
    const result = await this.authService.signUp(
      body && typeof body === 'object' && !Array.isArray(body)
        ? body
        : ({} as SignUpDto),
      {
        ipAddress: getClientIp(request.headers, request.ip),
        userAgent,
        deviceLabel: describeDevice(userAgent),
      },
    );

    setSessionCookie(response, result.token);
    return result.response;
  }

  @Post('sign-in')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 20, windowMs: 60_000, keyPrefix: 'auth:sign-in' })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async signIn(
    @Body() body: SignInDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const userAgent = this.readUserAgent(request);
    const result = await this.authService.signIn(
      body && typeof body === 'object' && !Array.isArray(body)
        ? body
        : ({} as SignInDto),
      {
        ipAddress: getClientIp(request.headers, request.ip),
        userAgent,
        deviceLabel: describeDevice(userAgent),
      },
    );

    setSessionCookie(response, result.token);
    return result.response;
  }

  @Get('session')
  @Header('Cache-Control', 'no-store')
  getSession(@Req() request: Request) {
    const token = readSessionToken(request.headers);
    if (!token) {
      throw new UnauthorizedException('Sign in required');
    }
    return this.authService.getSession(token);
  }

  @Post('sign-out')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readSessionToken(request.headers);
    if (token) {
      await this.authService.signOut(token);
    }
    clearSessionCookie(response);
    return { signedOut: true };
  }

  private readUserAgent(request: Request): string | null {
    const header = request.headers['user-agent'];
    return (Array.isArray(header) ? header[0] : header)?.slice(0, 500) ?? null;
  }
}

import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'velora_rate_limit';

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  keyPrefix?: string;
}

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);

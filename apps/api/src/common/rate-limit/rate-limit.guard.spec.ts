import { type ExecutionContext, HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RATE_LIMIT_KEY,
  type RateLimitOptions,
} from './rate-limit.decorator.js';
import { RateLimitGuard } from './rate-limit.guard.js';

interface TestResponse {
  response: { setHeader: ReturnType<typeof vi.fn> };
  headers: Record<string, string>;
}

interface TestRequest {
  ip: string;
  socket: { remoteAddress: string };
}

function createContext(
  request: TestRequest,
  handler: object,
  cls: object = {},
): { context: ExecutionContext; response: TestResponse['response']; headers: Record<string, string> } {
  const headers: Record<string, string> = {};
  const response = {
    setHeader: vi.fn((name: string, value: string) => {
      headers[name] = value;
    }),
  };
  const context = {
    getHandler: () => handler,
    getClass: () => cls,
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
  return { context, response, headers };
}

function createGuard(options?: RateLimitOptions) {
  const handler = function handler() {};
  if (options) {
    Reflect.defineMetadata(RATE_LIMIT_KEY, options, handler);
  }
  const guard = new RateLimitGuard(new Reflector());
  return { guard, handler };
}

function requestFromIp(ip: string): TestRequest {
  return { ip, socket: { remoteAddress: ip } };
}

describe('RateLimitGuard', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows routes without rate limit metadata', () => {
    const { guard, handler } = createGuard();
    const { context, headers } = createContext(
      requestFromIp('10.0.0.1'),
      handler,
    );

    expect(guard.canActivate(context)).toBe(true);
    expect(headers).toEqual({});
  });

  it('allows requests under the limit and sets rate limit headers', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00.000Z'));
    const { guard, handler } = createGuard({
      limit: 3,
      windowMs: 60_000,
      keyPrefix: 'test:under',
    });
    const { context, headers } = createContext(
      requestFromIp('10.0.0.1'),
      handler,
    );

    expect(guard.canActivate(context)).toBe(true);
    expect(headers['X-RateLimit-Limit']).toBe('3');
    expect(headers['X-RateLimit-Remaining']).toBe('2');
    expect(headers['X-RateLimit-Reset']).toBe(
      String(Math.ceil((Date.now() + 60_000) / 1000)),
    );
  });

  it('throws 429 with Retry-After once the limit is exceeded', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00.000Z'));
    const { guard, handler } = createGuard({
      limit: 2,
      windowMs: 60_000,
      keyPrefix: 'test:over',
    });

    guard.canActivate(
      createContext(requestFromIp('10.0.0.1'), handler).context,
    );
    guard.canActivate(
      createContext(requestFromIp('10.0.0.1'), handler).context,
    );
    const { context, headers } = createContext(
      requestFromIp('10.0.0.1'),
      handler,
    );

    try {
      guard.canActivate(context);
      expect.unreachable('Expected HttpException');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      const exception = error as HttpException;
      expect(exception.getStatus()).toBe(429);
      expect(exception.getResponse()).toEqual({
        statusCode: 429,
        message: 'Too many requests. Please try again shortly.',
      });
    }
    expect(headers['X-RateLimit-Remaining']).toBe('0');
    expect(headers['Retry-After']).toBe('60');
  });

  it('resets the bucket when the window expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00.000Z'));
    const { guard, handler } = createGuard({
      limit: 1,
      windowMs: 60_000,
      keyPrefix: 'test:window',
    });
    const ip = requestFromIp('10.0.0.1');

    expect(guard.canActivate(createContext(ip, handler).context)).toBe(true);
    expect(() =>
      guard.canActivate(createContext(ip, handler).context),
    ).toThrow(HttpException);

    vi.advanceTimersByTime(60_001);

    const { context, headers } = createContext(ip, handler);
    expect(guard.canActivate(context)).toBe(true);
    expect(headers['X-RateLimit-Remaining']).toBe('0');
  });

  it('tracks independent IPs and key prefixes separately', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00.000Z'));
    const first = createGuard({
      limit: 1,
      windowMs: 60_000,
      keyPrefix: 'test:first',
    });
    const second = createGuard({
      limit: 1,
      windowMs: 60_000,
      keyPrefix: 'test:second',
    });

    expect(
      first.guard.canActivate(
        createContext(requestFromIp('10.0.0.1'), first.handler).context,
      ),
    ).toBe(true);
    expect(
      first.guard.canActivate(
        createContext(requestFromIp('10.0.0.2'), first.handler).context,
      ),
    ).toBe(true);
    expect(
      second.guard.canActivate(
        createContext(requestFromIp('10.0.0.1'), second.handler).context,
      ),
    ).toBe(true);

    expect(() =>
      first.guard.canActivate(
        createContext(requestFromIp('10.0.0.1'), first.handler).context,
      ),
    ).toThrow(HttpException);
    expect(() =>
      second.guard.canActivate(
        createContext(requestFromIp('10.0.0.1'), second.handler).context,
      ),
    ).toThrow(HttpException);
    expect(
      first.guard.canActivate(
        createContext(requestFromIp('10.0.0.3'), first.handler).context,
      ),
    ).toBe(true);
  });

  it('clears buckets on reset', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00.000Z'));
    const { guard, handler } = createGuard({
      limit: 1,
      windowMs: 60_000,
      keyPrefix: 'test:reset',
    });
    const ip = requestFromIp('10.0.0.1');

    guard.canActivate(createContext(ip, handler).context);
    guard.reset();

    expect(guard.canActivate(createContext(ip, handler).context)).toBe(true);
  });
});

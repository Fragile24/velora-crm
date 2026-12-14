import {
  BadRequestException,
  ForbiddenException,
  type ArgumentsHost,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function createMockHost() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('preserves structured HttpException payloads such as PLAN_UPGRADE_REQUIRED', () => {
    const { host, status, json } = createMockHost();
    filter.catch(
      new ForbiddenException({
        statusCode: 403,
        code: 'PLAN_UPGRADE_REQUIRED',
        feature: 'campaigns',
        requiredPlan: 'PRO',
        message: 'Campaigns is available on the Growth plan and above.',
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: 'PLAN_UPGRADE_REQUIRED',
        feature: 'campaigns',
      }),
    );
  });

  it('maps Multer LIMIT_FILE_SIZE to 413 with a friendly message', () => {
    const { host, status, json } = createMockHost();
    const err = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({
      statusCode: 413,
      code: 'FILE_TOO_LARGE',
      message: 'Documents must be 5 MB or smaller',
    });
  });

  it('maps escaped Prisma P2002 / P2025 / P2003 / P1001 errors cleanly', () => {
    const cases: [string, number, string][] = [
      ['P2002', 409, 'Resource already exists'],
      ['P2025', 404, 'Resource not found'],
      ['P2003', 400, 'Referenced record does not exist'],
      ['P1001', 503, 'Service is temporarily unavailable. Please try again.'],
    ];

    for (const [code, expectedStatus, expectedMessage] of cases) {
      const { host, status, json } = createMockHost();
      filter.catch({ code, message: 'raw prisma internals' }, host);
      expect(status).toHaveBeenCalledWith(expectedStatus);
      expect(json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: expectedStatus,
          message: expectedMessage,
        }),
      );
    }
  });

  it('maps malformed JSON body errors to 400', () => {
    const { host, status, json } = createMockHost();
    const err = Object.assign(new SyntaxError('Unexpected token'), {
      status: 400,
      type: 'entity.parse.failed',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Invalid JSON request body',
    });
  });

  it('sanitizes unexpected errors without leaking internal details', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new Error('SELECT * FROM secret_table failed'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong on our end. Please try again.',
    });
  });

  it('preserves standard BadRequestException strings', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new BadRequestException('Email is required'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        message: 'Email is required',
      }),
    );
  });
});

import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

interface NormalizedErrorBody {
  statusCode: number;
  message: string | string[];
  code?: string;
  [key: string]: unknown;
}

const PRISMA_UNAVAILABLE_CODES = new Set([
  'P1001',
  'P1002',
  'P1008',
  'P1017',
  'P2024',
  'P2028',
  'P2037',
]);

const PRISMA_BAD_REQUEST_CODES = new Set([
  'P2000',
  'P2003',
  'P2007',
  'P2020',
  'P2023',
]);

function normalizeException(exception: unknown): {
  status: number;
  body: NormalizedErrorBody;
  logServerError: boolean;
} {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const raw = exception.getResponse();

    if (typeof raw === 'string') {
      return {
        status,
        body: { statusCode: status, message: raw },
        logServerError: status >= 500,
      };
    }

    if (raw && typeof raw === 'object') {
      const record = raw as Record<string, unknown>;
      const message =
        typeof record.message === 'string' || Array.isArray(record.message)
          ? (record.message as string | string[])
          : exception.message || 'Request failed';
      return {
        status,
        body: {
          ...record,
          statusCode: status,
          message,
        },
        logServerError: status >= 500,
      };
    }

    return {
      status,
      body: {
        statusCode: status,
        message: exception.message || 'Request failed',
      },
      logServerError: status >= 500,
    };
  }

  const errObj = exception as
    | {
        name?: string;
        code?: string;
        type?: string;
        status?: number;
        statusCode?: number;
      }
    | undefined;

  // Multer file upload errors
  if (errObj?.name === 'MulterError') {
    if (errObj.code === 'LIMIT_FILE_SIZE') {
      return {
        status: HttpStatus.PAYLOAD_TOO_LARGE,
        body: {
          statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
          code: 'FILE_TOO_LARGE',
          message: 'Documents must be 5 MB or smaller',
        },
        logServerError: false,
      };
    }
    return {
      status: HttpStatus.BAD_REQUEST,
      body: {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'INVALID_UPLOAD',
        message: 'Invalid file upload',
      },
      logServerError: false,
    };
  }

  // Express body-parser errors (oversized payload or malformed JSON)
  if (errObj?.type === 'entity.too.large') {
    return {
      status: HttpStatus.PAYLOAD_TOO_LARGE,
      body: {
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload is too large',
      },
      logServerError: false,
    };
  }

  if (
    errObj?.type === 'entity.parse.failed' ||
    (exception instanceof SyntaxError &&
      (errObj?.status === 400 || errObj?.statusCode === 400))
  ) {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'INVALID_JSON',
        message: 'Invalid JSON request body',
      },
      logServerError: false,
    };
  }

  // Prisma known / initialization errors that escaped repository handling
  const prismaCode = typeof errObj?.code === 'string' ? errObj.code : null;
  if (prismaCode === 'P2002') {
    return {
      status: HttpStatus.CONFLICT,
      body: {
        statusCode: HttpStatus.CONFLICT,
        code: 'CONFLICT',
        message: 'Resource already exists',
      },
      logServerError: false,
    };
  }
  if (prismaCode === 'P2034') {
    return {
      status: HttpStatus.CONFLICT,
      body: {
        statusCode: HttpStatus.CONFLICT,
        code: 'CONFLICT',
        message: 'The request conflicted with another operation. Please try again.',
      },
      logServerError: false,
    };
  }
  if (errObj?.name === 'PrismaClientValidationError') {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'INVALID_REQUEST',
        message: 'Invalid request data',
      },
      logServerError: false,
    };
  }
  if (prismaCode === 'P2025') {
    return {
      status: HttpStatus.NOT_FOUND,
      body: {
        statusCode: HttpStatus.NOT_FOUND,
        code: 'NOT_FOUND',
        message: 'Resource not found',
      },
      logServerError: false,
    };
  }
  if (prismaCode && PRISMA_BAD_REQUEST_CODES.has(prismaCode)) {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'INVALID_REFERENCE',
        message:
          prismaCode === 'P2003'
            ? 'Referenced record does not exist'
            : 'Invalid request data',
      },
      logServerError: false,
    };
  }
  if (
    (prismaCode && PRISMA_UNAVAILABLE_CODES.has(prismaCode)) ||
    errObj?.name === 'PrismaClientInitializationError'
  ) {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      body: {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service is temporarily unavailable. Please try again.',
      },
      logServerError: true,
    };
  }

  // Sanitized 500 fallback — never leak stack traces or internal SQL to clients
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong on our end. Please try again.',
    },
    logServerError: true,
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const { status, body, logServerError } = normalizeException(exception);

    if (logServerError) {
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    if (response.headersSent) {
      return;
    }

    if (typeof response.status === 'function') {
      response.status(status).json(body);
    }
  }
}

import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

interface PrismaKnownError {
  code?: string;
}

export interface PrismaErrorMessages {
  conflict?: string;
  notFound?: string;
  foreignKey?: string;
}

export function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (error as PrismaKnownError | undefined)?.code === 'P2002';
}

function flattenConstraintValue(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) {
    return value.flatMap((item) => flattenConstraintValue(item));
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return [
      ...(typeof record.constraint === 'string' ? [record.constraint] : []),
      ...(typeof record.field_name === 'string' ? [record.field_name] : []),
      ...(typeof record.name === 'string' ? [record.name] : []),
    ];
  }
  return [];
}

export function getPrismaConstraint(error: unknown): string {
  const meta = (error as { meta?: Record<string, unknown> } | undefined)?.meta;
  if (!meta) return '';
  const driverError = meta.driverAdapterError as
    | { cause?: { constraint?: unknown; originalMessage?: unknown } }
    | undefined;
  const parts = [
    ...flattenConstraintValue(driverError?.cause?.constraint),
    ...flattenConstraintValue(meta.target),
    ...flattenConstraintValue(meta.constraint),
    ...(typeof meta.field_name === 'string' ? [meta.field_name] : []),
  ];
  const originalMessage =
    typeof driverError?.cause?.originalMessage === 'string'
      ? driverError.cause.originalMessage
      : '';
  if (originalMessage) parts.push(originalMessage);
  return parts.join(',').toLowerCase();
}

export function rethrowPrismaError(
  error: unknown,
  messages: PrismaErrorMessages = {},
): never {
  const code = (error as PrismaKnownError | undefined)?.code;

  if (code === 'P2002') {
    throw new ConflictException(messages.conflict ?? 'Resource already exists');
  }
  if (code === 'P2025') {
    throw new NotFoundException(messages.notFound ?? 'Resource not found');
  }
  if (code === 'P2003') {
    throw new BadRequestException(
      messages.foreignKey ?? 'Referenced record does not exist',
    );
  }

  throw error;
}

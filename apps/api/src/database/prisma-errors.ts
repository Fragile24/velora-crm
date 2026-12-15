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

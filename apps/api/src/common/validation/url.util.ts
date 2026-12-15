import { BadRequestException } from '@nestjs/common';

const MAX_URL_LENGTH = 2_048;
const MAX_AVATAR_DATA_LENGTH = 100_000;
const DATA_IMAGE_PATTERN =
  /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Normalizes an optional public URL supplied by the client. Only absolute
 * HTTP(S) URLs are accepted so avatar sources cannot become `javascript:`
 * or local-file references.
 */
export function normalizeOptionalHttpUrl(
  value: unknown,
  fieldName = 'URL',
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') {
    throw new BadRequestException(`${fieldName} must be a string`);
  }

  if (/\p{Cc}/u.test(value)) {
    throw new BadRequestException(
      `${fieldName} must not contain control characters`,
    );
  }

  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_URL_LENGTH) {
    throw new BadRequestException(`${fieldName} is too long`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestException(
      `${fieldName} must be a valid URL starting with http:// or https://`,
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BadRequestException(
      `${fieldName} must be a valid URL starting with http:// or https://`,
    );
  }

  return parsed.toString();
}

/**
 * Avatars may be uploaded through the UI, in which case the client sends a
 * resized raster image as a base64 data URL. Legacy absolute HTTP(S) URLs are
 * still accepted for records that already use one.
 */
export function normalizeOptionalAvatarUrl(
  value: unknown,
  fieldName = 'Avatar URL',
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') {
    throw new BadRequestException(`${fieldName} must be a string`);
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (DATA_IMAGE_PATTERN.test(trimmed)) {
    if (trimmed.length > MAX_AVATAR_DATA_LENGTH) {
      throw new BadRequestException(`${fieldName} is too large`);
    }
    return trimmed;
  }

  return normalizeOptionalHttpUrl(trimmed, fieldName);
}

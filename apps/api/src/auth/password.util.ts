import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './auth.constants.js';

const KEY_LENGTH = 64;
const DUMMY_SALT = '00112233445566778899aabbccddeeff';
const DUMMY_HASH = scryptSync('velora-dummy-password-guard', DUMMY_SALT, KEY_LENGTH);
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
): boolean {
  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return false;
  }

  if (!storedHash) {
    // Perform an equivalent scrypt derivation so missing-user lookups do not leak via timing.
    const dummy = scryptSync(password, DUMMY_SALT, KEY_LENGTH);
    timingSafeEqual(DUMMY_HASH, dummy);
    return false;
  }

  const [scheme, salt, hash] = storedHash.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) {
    const dummy = scryptSync(password, DUMMY_SALT, KEY_LENGTH);
    timingSafeEqual(DUMMY_HASH, dummy);
    return false;
  }

  const expected = Buffer.from(hash, 'hex');
  const derived = scryptSync(password, salt, KEY_LENGTH);
  if (expected.length !== derived.length) return false;

  return timingSafeEqual(expected, derived);
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPasswordAsync(
  password: string,
  storedHash: string | null | undefined,
): Promise<boolean> {
  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return false;
  }

  if (!storedHash) {
    const dummy = await scryptAsync(password, DUMMY_SALT, KEY_LENGTH);
    timingSafeEqual(DUMMY_HASH, dummy);
    return false;
  }

  const [scheme, salt, hash] = storedHash.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) {
    const dummy = await scryptAsync(password, DUMMY_SALT, KEY_LENGTH);
    timingSafeEqual(DUMMY_HASH, dummy);
    return false;
  }

  const expected = Buffer.from(hash, 'hex');
  const derived = await scryptAsync(password, salt, KEY_LENGTH);
  if (expected.length !== derived.length) return false;

  return timingSafeEqual(expected, derived);
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string') return 'Password is required';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number';
  }
  return null;
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email || null;
}

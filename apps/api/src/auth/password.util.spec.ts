import {
  hashPassword,
  hashPasswordAsync,
  normalizeEmail,
  validatePassword,
  verifyPassword,
  verifyPasswordAsync,
} from './password.util.js';

describe('password utilities', () => {
  it('hashes and verifies a password with a unique salt', () => {
    const first = hashPassword('Velora123!');
    const second = hashPassword('Velora123!');

    expect(first).not.toBe(second);
    expect(verifyPassword('Velora123!', first)).toBe(true);
    expect(verifyPassword('Wrong123!', first)).toBe(false);
    expect(verifyPassword('Velora123!', null)).toBe(false);
  });

  it('hashes and verifies a password asynchronously with the same format', async () => {
    const first = await hashPasswordAsync('Velora123!');
    const second = await hashPasswordAsync('Velora123!');

    expect(first).not.toBe(second);
    expect(first).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    await expect(verifyPasswordAsync('Velora123!', first)).resolves.toBe(true);
    await expect(verifyPasswordAsync('Wrong123!', first)).resolves.toBe(false);
    await expect(verifyPasswordAsync('Velora123!', null)).resolves.toBe(false);
    await expect(
      verifyPasswordAsync('Velora123!', 'not-a-valid-hash'),
    ).resolves.toBe(false);
    expect(verifyPassword('Velora123!', first)).toBe(true);
    expect(await verifyPasswordAsync('Velora123!', hashPassword('Velora123!'))).toBe(
      true,
    );
  });

  it('validates password strength', () => {
    expect(validatePassword('short1')).toBe(
      'Password must be at least 8 characters',
    );
    expect(validatePassword('onlyletters')).toBe(
      'Password must include at least one letter and one number',
    );
    expect(validatePassword('Velora123!')).toBeNull();
  });

  it('normalizes email addresses', () => {
    expect(normalizeEmail('  Maya.Lin@Velora.IO ')).toBe('maya.lin@velora.io');
    expect(normalizeEmail('')).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
  });
});

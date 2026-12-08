import {
  hashPassword,
  normalizeEmail,
  validatePassword,
  verifyPassword,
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

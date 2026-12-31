import { describe, expect, it } from 'vitest';
import { UserRole } from '@/types/types';
import { registerSchema } from './registerValidation';

const validForm = {
  email: 'anna@example.com',
  password: 'Password1',
  confirmPassword: 'Password1',
  role: UserRole.TENANT,
  privacyConsent: true,
};

const getInvalidFields = (changes: object) => {
  const result = registerSchema.safeParse({ ...validForm, ...changes });

  return result.error?.issues.map(({ path }) => path.join('.')) ?? [];
};

describe('registerSchema', () => {
  it.each([UserRole.TENANT, UserRole.LANDLORD])('accepts a %s', (role) => {
    expect(getInvalidFields({ role })).toEqual([]);
  });

  it.each([
    [{ role: UserRole.ADMIN }, 'role'],
    [{ email: 'anna' }, 'email'],
    [{ confirmPassword: 'Password2' }, 'confirmPassword'],
    [{ privacyConsent: false }, 'privacyConsent'],
  ])('rejects %j', (changes, field) => {
    expect(getInvalidFields(changes)).toEqual([field]);
  });

  it.each(['Pass1', 'password1', 'PASSWORD1', 'Password'])(
    'rejects %s as too weak',
    (password) => {
      expect(
        getInvalidFields({ password, confirmPassword: password })
      ).toContain('password');
    }
  );
});

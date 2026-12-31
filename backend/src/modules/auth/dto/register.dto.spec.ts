import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  const registration = {
    email: 'Tenant@EXAMPLE.com',
    password: 'secret',
    role: 'tenant',
    privacyConsent: true,
  };

  it.each(['landlord', 'tenant'])(
    'accepts the %s role and normalizes the email to lowercase',
    async (role) => {
      const dto = plainToInstance(RegisterDto, { ...registration, role });

      expect(dto.email).toBe('tenant@example.com');
      expect(await validate(dto)).toEqual([]);
    },
  );

  it.each([
    ['email', 'invalid'],
    ['password', 'short'],
    ['role', 'unknown'],
    ['role', 'admin'],
  ])('rejects %s set to %s', async (field, value) => {
    const dto = plainToInstance(RegisterDto, {
      ...registration,
      [field]: value,
    });

    expect(await validate(dto)).toMatchObject([{ property: field }]);
  });

  it('requires privacy consent to be provided', async () => {
    const { privacyConsent: _consent, ...input } = registration;
    const dto = plainToInstance(RegisterDto, input);

    expect(await validate(dto)).toMatchObject([{ property: 'privacyConsent' }]);
  });
});

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from './login.dto';

describe('LoginDto', () => {
  it('normalizes the email to lowercase', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'Tenant@EXAMPLE.com',
      password: 'secret123',
    });

    expect(dto.email).toBe('tenant@example.com');
    expect(await validate(dto)).toEqual([]);
  });

  it('rejects an invalid email', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'invalid',
      password: 'secret123',
    });

    expect(await validate(dto)).toMatchObject([{ property: 'email' }]);
  });
});

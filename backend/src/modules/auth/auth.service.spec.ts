import { ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import { createMockUser } from '../../../test/test-helpers';
import { ExceptionConstants, UnauthorizedException } from '../../exceptions';
import { User, UserRole } from '../users/entities/user.entity';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './jwt/jwt-payload.interface';

describe('AuthService', () => {
  const credentials = { email: 'tenant@example.com', password: 'secret123' };
  const registration: RegisterDto = {
    ...credentials,
    role: UserRole.TENANT,
    privacyConsent: true,
  };
  const users = {
    findOne: jest.fn<Promise<User | null>, [object]>(),
    update: jest.fn<Promise<void>, [string, Partial<User>]>(),
    create: (data: Partial<User>) => data,
    save: jest.fn<Promise<void>, [Partial<User>]>(),
  };
  const jwt = new JwtService({
    secret: 'unit-test-secret',
    signOptions: { noTimestamp: true },
  });
  const sign = jest.spyOn(jwt, 'sign');
  let service: AuthService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: users },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue(null);
    users.save.mockResolvedValue();
  });

  describe('login', () => {
    const user = createMockUser({
      email: credentials.email,
      passwordHash: bcrypt.hashSync(credentials.password, 4),
    });

    it('issues a token for the authenticated user and records the login time', async () => {
      users.findOne.mockResolvedValue(user);
      const start = Date.now();

      const result = await service.login(credentials);

      expect(jwt.verify<JwtPayload>(result.access_token)).toEqual({
        sub: user.id,
        email: user.email,
        role: user.role,
      });
      const [id, changes] = users.update.mock.calls[0];
      expect(id).toBe(user.id);
      expect(changes.lastLoginAt).toBeInstanceOf(Date);
      expect(changes.lastLoginAt?.getTime()).toBeGreaterThanOrEqual(start);
      expect(changes.lastLoginAt?.getTime()).toBeLessThanOrEqual(Date.now());
    });

    it.each([
      {
        reason: 'wrong password',
        account: user,
        input: { ...credentials, password: 'wrong' },
      },
      {
        reason: 'unknown email',
        account: null,
        input: { ...credentials, email: 'unknown@example.com' },
      },
      {
        reason: 'missing password hash',
        account: { ...user, passwordHash: null },
        input: credentials,
      },
      {
        reason: 'inactive account',
        account: { ...user, isActive: false },
        input: credentials,
      },
    ])(
      'returns the same credentials error without side effects for $reason',
      async ({ account, input }) => {
        users.findOne.mockResolvedValue(account);

        const login = service.login(input);

        await expect(login).rejects.toBeInstanceOf(UnauthorizedException);
        await expect(login).rejects.toHaveProperty(
          'message',
          ExceptionConstants.AuthErrors.invalidCredentials.message,
        );
        expect(sign).not.toHaveBeenCalled();
        expect(users.update).not.toHaveBeenCalled();
      },
    );
  });

  describe('register', () => {
    it('stores a bcrypt hash of the supplied password and no plaintext password', async () => {
      await service.register(registration);

      expect(users.save).toHaveBeenCalledTimes(1);
      const [saved] = users.save.mock.calls[0];
      expect(saved).not.toHaveProperty('password');
      expect(saved.passwordHash).not.toBe(registration.password);
      await expect(
        bcrypt.compare(registration.password, saved.passwordHash ?? ''),
      ).resolves.toBe(true);
    });

    it('rejects an email already in use without saving a user', async () => {
      users.findOne.mockResolvedValue(
        createMockUser({ email: registration.email }),
      );

      await expect(service.register(registration)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(users.save).not.toHaveBeenCalled();
    });

    it('reports an email taken by a parallel registration', async () => {
      users.save.mockRejectedValue(
        new QueryFailedError(
          'INSERT',
          [],
          Object.assign(new Error('duplicate key'), { code: '23505' }),
        ),
      );

      await expect(service.register(registration)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('passes other database errors on', async () => {
      const failure = new Error('connection lost');
      users.save.mockRejectedValue(failure);

      await expect(service.register(registration)).rejects.toBe(failure);
    });

    it('stores empty names as null and defaults marketing consent to false', async () => {
      await service.register({ ...registration, firstName: '', lastName: '' });

      expect(users.save).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: null,
          lastName: null,
          marketingConsent: false,
        }),
      );
    });
  });
});

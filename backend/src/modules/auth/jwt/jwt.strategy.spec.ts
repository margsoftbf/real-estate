import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createMockUser } from '../../../../test/test-helpers';
import { User } from '../../users/entities/user.entity';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const user = createMockUser();
  const payload = { sub: user.id, email: user.email, role: user.role };
  const findOne = jest.fn<Promise<User | null>, [object]>();
  let strategy: JwtStrategy;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: getRepositoryToken(User), useValue: { findOne } },
        {
          provide: ConfigService,
          useValue: new ConfigService({ JWT_SECRET: 'unit-test-secret' }),
        },
      ],
    }).compile();
    strategy = moduleRef.get(JwtStrategy);
  });

  it('returns the active user identified by the subject without their password hash', async () => {
    findOne.mockResolvedValue(user);

    const result = await strategy.validate(payload);

    expect(findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: payload.sub } }),
    );
    expect(result).toMatchObject({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it.each([
    ['rejects', 'before', -1],
    ['accepts', 'in the same second as', 0],
  ])('%s a token issued %s the password change', async (result, _, offset) => {
    const passwordChangedAt = new Date('2027-01-01T12:00:00.700Z');
    const iat = Date.parse('2027-01-01T12:00:00Z') / 1000 + offset;
    findOne.mockResolvedValue({ ...user, passwordChangedAt });

    const outcome = strategy.validate({ ...payload, iat });

    await (result === 'rejects'
      ? expect(outcome).rejects.toBeInstanceOf(UnauthorizedException)
      : expect(outcome).resolves.toHaveProperty('id', user.id));
  });

  it('rejects a token without a subject even when a user could be found', async () => {
    findOne.mockResolvedValue(user);

    await expect(
      strategy.validate({ ...payload, sub: '' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    { status: 'missing', account: null },
    { status: 'inactive', account: createMockUser({ isActive: false }) },
  ])('rejects a $status user', async ({ account }) => {
    findOne.mockResolvedValue(account);

    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

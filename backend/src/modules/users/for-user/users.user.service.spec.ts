import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  createMinimalMockUser,
  createMockUser,
} from '../../../../test/test-helpers';
import { User } from '../entities/user.entity';
import { UsersUserService } from './users.user.service';

describe('UsersUserService', () => {
  const user = createMockUser();
  const otherUser = createMinimalMockUser({ id: 'other-user', slug: 'other' });
  let stored: Map<string, User>;

  const users = {
    findOne: ({ where }: { where: { id: string } }) =>
      Promise.resolve(stored.get(where.id) ?? null),
    update: jest.fn((id: string, changes: Partial<User>) => {
      stored.set(id, { ...stored.get(id)!, ...changes });
      return Promise.resolve();
    }),
  };
  let service: UsersUserService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersUserService,
        { provide: getRepositoryToken(User), useValue: users },
      ],
    }).compile();
    service = moduleRef.get(UsersUserService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    stored = new Map([user, otherUser].map((entry) => [entry.id, entry]));
  });

  it.each([
    ['complete', user],
    ['minimal', otherUser],
  ])(
    'returns a %s profile without internal fields',
    async (_kind, { id, ...account }) => {
      const {
        passwordHash: _passwordHash,
        passwordChangedAt: _passwordChangedAt,
        deletedAt: _deletedAt,
        properties: _properties,
        ...profile
      } = account;

      await expect(service.readUserInfo(id)).resolves.toStrictEqual(profile);
    },
  );

  it('rejects reading a missing user', async () => {
    await expect(service.readUserInfo('missing')).rejects.toThrow(
      new NotFoundException('User not found'),
    );
  });

  it('returns the updated profile and leaves other users unchanged', async () => {
    const changes = { firstName: '', marketingConsent: false, city: 'Gdansk' };
    stored.set(user.id, { ...user, marketingConsent: true });

    const profile = await service.updateUser(user.id, changes);

    expect(profile).toMatchObject({ ...changes, lastName: user.lastName });
    expect(stored.get(otherUser.id)).toEqual(otherUser);
  });

  it('does not update a missing user', async () => {
    await expect(
      service.updateUser('missing', { city: 'Gdansk' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(users.update).not.toHaveBeenCalled();
  });

  it('finds a user by id and returns null for an unknown one', async () => {
    await expect(service.findById(otherUser.id)).resolves.toBe(otherUser);
    await expect(service.findById('missing')).resolves.toBeNull();
  });
});

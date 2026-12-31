import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createMockUser } from '../../../test/test-helpers';
import { EmailContent } from '../emails/email-sender';
import { EmailQueueService } from '../emails/email-queue.service';
import { User } from '../users/entities/user.entity';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const HOUR_MS = 3_600_000;
  const jwt = new JwtService({ secret: 'secret' });
  const emailQueue = {
    add: jest.fn<Promise<void>, [EmailContent]>(),
    countSince: jest.fn<Promise<number>, []>(),
  };
  let user: User;
  let service: PasswordService;

  const findActiveUser = (where: Partial<User>) =>
    Promise.resolve(
      Object.entries(where).every(
        ([field, value]) => user[field as keyof User] === value,
      )
        ? user
        : null,
    );
  const manager = {
    findOne: (_entity: unknown, { where }: { where: Partial<User> }) =>
      findActiveUser(where),
  };
  const users = {
    manager: {
      transaction: (run: (transactionManager: typeof manager) => unknown) =>
        run(manager),
    },
    findOneBy: findActiveUser,
    findOneByOrFail: () => Promise.resolve(user),
    update: (_where: object, changes: Partial<User>) => {
      Object.assign(user, changes);

      return Promise.resolve({ affected: 1 });
    },
  };

  const requestToken = async () => {
    await service.requestReset(user.email);
    const [{ text }] = emailQueue.add.mock.calls[0];

    return /#token=(\S+)/.exec(text)?.[1] ?? '';
  };

  beforeEach(async () => {
    emailQueue.add.mockReset();
    emailQueue.countSince.mockResolvedValue(0);
    user = createMockUser();
    const moduleRef = await Test.createTestingModule({
      providers: [
        PasswordService,
        { provide: getRepositoryToken(User), useValue: users },
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: new ConfigService({ JWT_SECRET: 'secret' }),
        },
        { provide: EmailQueueService, useValue: emailQueue },
      ],
    }).compile();
    service = moduleRef.get(PasswordService);
  });

  afterEach(() => jest.useRealTimers());

  it('sets the new password with the token from the email', async () => {
    await service.reset(await requestToken(), 'new-password');

    await expect(
      bcrypt.compare('new-password', user.passwordHash ?? ''),
    ).resolves.toBe(true);
  });

  it('sends nothing after three emails within an hour', async () => {
    emailQueue.countSince.mockResolvedValue(3);

    await service.requestReset(user.email);

    expect(emailQueue.add).not.toHaveBeenCalled();
  });

  it('accepts a token only once', async () => {
    const token = await requestToken();
    await service.reset(token, 'new-password');

    await expect(service.reset(token, 'another')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a token after an hour', async () => {
    const token = await requestToken();
    jest.useFakeTimers({
      now: Date.now() + HOUR_MS + 1000,
      doNotFake: ['nextTick', 'setImmediate'],
    });

    await expect(service.reset(token, 'new-password')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an access token', async () => {
    const accessToken = jwt.sign({ sub: user.id });

    await expect(
      service.reset(accessToken, 'new-password'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('changes the password only when the current one is right', async () => {
    user.passwordHash = await bcrypt.hash('current', 4);

    await expect(
      service.change(user.id, 'wrong', 'new-password'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(user.passwordChangedAt).toBeNull();

    await service.change(user.id, 'current', 'new-password');
    expect(user.passwordChangedAt).toBeInstanceOf(Date);
    await expect(
      bcrypt.compare('new-password', user.passwordHash),
    ).resolves.toBe(true);
  });

  it('does not reveal a missing or inactive account', async () => {
    await expect(service.requestReset('missing@example.com')).resolves.toBe(
      undefined,
    );
    user.isActive = false;
    await expect(service.requestReset(user.email)).resolves.toBe(undefined);

    expect(emailQueue.add).not.toHaveBeenCalled();
  });
});

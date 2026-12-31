import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmailSender } from './email-sender';
import { EmailWorkerService } from './email-worker.service';
import { Email, EmailStatus } from './entities/email.entity';

describe('EmailWorkerService', () => {
  const now = new Date('2027-01-01T12:00:00Z');
  const manager = {
    findOne: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn(),
  };
  const sender = { send: jest.fn() };
  let worker: EmailWorkerService;

  const queue = (...emails: Partial<Email>[]) => {
    for (const email of emails) {
      manager.findOne.mockResolvedValueOnce(email);
    }
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.useFakeTimers({ now });
    manager.findOne.mockResolvedValue(null);
    manager.transaction.mockImplementation((run) => run(manager));
    const moduleRef = await Test.createTestingModule({
      providers: [
        EmailWorkerService,
        { provide: getRepositoryToken(Email), useValue: { manager } },
        { provide: EmailSender, useValue: sender },
      ],
    }).compile();
    moduleRef.useLogger(false);
    worker = moduleRef.get(EmailWorkerService);
  });

  afterEach(() => jest.useRealTimers());

  it('sends every waiting email', async () => {
    queue({ id: '1', attempts: 0 }, { id: '2', attempts: 0 });

    await worker.sendPending();

    expect(sender.send).toHaveBeenCalledTimes(2);
    expect(manager.update).toHaveBeenCalledWith(Email, '2', {
      attempts: 1,
      status: EmailStatus.SENT,
      lastError: null,
      text: '',
    });
  });

  it.each([
    [0, EmailStatus.PENDING, 1],
    [2, EmailStatus.PENDING, 4],
    [4, EmailStatus.FAILED, 16],
  ])(
    'after %i failed attempts marks the next failure as %s',
    async (attempts, status, delayMinutes) => {
      queue({ id: '1', attempts });
      sender.send.mockRejectedValue(new Error('Mailbox unavailable'));

      await worker.sendPending();

      expect(manager.update).toHaveBeenCalledWith(Email, '1', {
        attempts: attempts + 1,
        status,
        lastError: 'Mailbox unavailable',
        nextAttemptAt: new Date(now.getTime() + delayMinutes * 60_000),
      });
    },
  );

  it('does not start a second run before the first one ends', async () => {
    let finish = () => {};
    sender.send.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    queue({ id: '1', attempts: 0 }, { id: '2', attempts: 0 });

    const firstRun = worker.sendPending();
    await worker.sendPending();
    expect(sender.send).toHaveBeenCalledTimes(1);

    finish();
    await firstRun;
    expect(sender.send).toHaveBeenCalledTimes(2);
  });

  it('works again after the database fails', async () => {
    manager.transaction.mockRejectedValueOnce(new Error('connection lost'));
    await worker.sendPending();
    queue({ id: '1', attempts: 0 });

    await worker.sendPending();

    expect(sender.send).toHaveBeenCalledTimes(1);
  });
});

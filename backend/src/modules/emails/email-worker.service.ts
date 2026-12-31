import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, LessThanOrEqual, Repository } from 'typeorm';
import { EmailSender } from './email-sender';
import { Email, EmailStatus } from './entities/email.entity';

const POLL_INTERVAL_MS = 5000;
const BATCH_SIZE = 10;
const MAX_ATTEMPTS = 5;
const FIRST_RETRY_DELAY_MS = 60_000;

@Injectable()
export class EmailWorkerService {
  private readonly logger = new Logger(EmailWorkerService.name);
  private isRunning = false;

  constructor(
    @InjectRepository(Email)
    private emailRepository: Repository<Email>,
    private emailSender: EmailSender,
  ) {}

  @Interval(POLL_INTERVAL_MS)
  async sendPending(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      for (let count = 0; count < BATCH_SIZE; count++) {
        const hasSentEmail = await this.emailRepository.manager.transaction(
          (manager) => this.sendNext(manager),
        );

        if (!hasSentEmail) {
          return;
        }
      }
    } catch (error) {
      this.logger.error('The email queue could not be processed', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async sendNext(manager: EntityManager): Promise<boolean> {
    // Skipping locked rows lets several instances share the queue.
    const email = await manager.findOne(Email, {
      where: {
        status: EmailStatus.PENDING,
        nextAttemptAt: LessThanOrEqual(new Date()),
      },
      order: { nextAttemptAt: 'ASC' },
      lock: { mode: 'pessimistic_write', onLocked: 'skip_locked' },
    });

    if (!email) {
      return false;
    }

    await manager.update(Email, email.id, await this.attempt(email));

    return true;
  }

  private async attempt(email: Email): Promise<Partial<Email>> {
    const attempts = email.attempts + 1;

    try {
      await this.emailSender.send(email);

      // The text may contain a password reset link, so it is not kept.
      return {
        attempts,
        status: EmailStatus.SENT,
        lastError: null,
        text: '',
      };
    } catch (error) {
      this.logger.warn(`Email ${email.id} failed, attempt ${attempts}`);

      return {
        attempts,
        status:
          attempts < MAX_ATTEMPTS ? EmailStatus.PENDING : EmailStatus.FAILED,
        lastError: error instanceof Error ? error.message : String(error),
        nextAttemptAt: new Date(
          Date.now() + FIRST_RETRY_DELAY_MS * 2 ** email.attempts,
        ),
      };
    }
  }
}

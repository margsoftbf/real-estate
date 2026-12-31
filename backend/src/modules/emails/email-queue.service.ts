import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, MoreThan, Repository } from 'typeorm';
import { EmailContent } from './email-sender';
import { Email } from './entities/email.entity';

@Injectable()
export class EmailQueueService {
  constructor(
    @InjectRepository(Email)
    private emailRepository: Repository<Email>,
  ) {}

  // Pass the manager of an open transaction to queue the email only if it commits.
  async add(
    email: EmailContent,
    manager: EntityManager = this.emailRepository.manager,
  ): Promise<void> {
    await manager.insert(Email, email);
  }

  countSince(
    { recipient, subject }: Pick<EmailContent, 'recipient' | 'subject'>,
    since: Date,
    manager: EntityManager,
  ): Promise<number> {
    return manager.countBy(Email, {
      recipient,
      subject,
      createdAt: MoreThan(since),
    });
  }
}

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailQueueService } from './email-queue.service';
import {
  EmailSender,
  LogEmailSender,
  MissingEmailSender,
  SmtpEmailSender,
} from './email-sender';
import { EmailWorkerService } from './email-worker.service';
import { Email } from './entities/email.entity';

const createEmailSender = (config: ConfigService): EmailSender => {
  const smtpUrl = config.get<string>('SMTP_URL');

  if (smtpUrl) {
    return new SmtpEmailSender(smtpUrl, config.getOrThrow('EMAIL_FROM'));
  }

  return config.get('NODE_ENV') === 'production'
    ? new MissingEmailSender()
    : new LogEmailSender();
};

@Module({
  imports: [TypeOrmModule.forFeature([Email])],
  providers: [
    EmailQueueService,
    EmailWorkerService,
    {
      provide: EmailSender,
      inject: [ConfigService],
      useFactory: createEmailSender,
    },
  ],
  exports: [EmailQueueService],
})
export class EmailsModule {}

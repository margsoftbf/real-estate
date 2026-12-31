import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

const TIMEOUT_MS = 10_000;

export interface EmailContent {
  recipient: string;
  subject: string;
  text: string;
}

export abstract class EmailSender {
  abstract send(email: EmailContent): Promise<void>;
}

export class LogEmailSender extends EmailSender {
  private readonly logger = new Logger(LogEmailSender.name);

  send({ recipient, subject, text }: EmailContent): Promise<void> {
    this.logger.log(`To: ${recipient}\nSubject: ${subject}\n\n${text}`);

    return Promise.resolve();
  }
}

export class MissingEmailSender extends EmailSender {
  send(): Promise<void> {
    return Promise.reject(new Error('SMTP_URL is not set'));
  }
}

export class SmtpEmailSender extends EmailSender {
  private readonly transport: ReturnType<typeof createTransport>;

  constructor(
    smtpUrl: string,
    private readonly from: string,
  ) {
    super();
    this.transport = createTransport({
      url: smtpUrl,
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send({ recipient, subject, text }: EmailContent): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      to: recipient,
      subject,
      text,
    });
  }
}

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum EmailStatus {
  PENDING = 'pending',
  SENT = 'sent',
  FAILED = 'failed',
}

@Entity('emails')
@Index(['nextAttemptAt'], { where: `"status" = 'pending'` })
export class Email {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_emails_recipient')
  @Column('varchar')
  recipient: string;

  @Column('varchar')
  subject: string;

  @Column('text')
  text: string;

  @Column('enum', { enum: EmailStatus, default: EmailStatus.PENDING })
  status: EmailStatus;

  @Column('int', { default: 0 })
  attempts: number;

  @Column('timestamp with time zone', { default: () => 'now()' })
  nextAttemptAt: Date;

  @Column('text', { nullable: true })
  lastError: string | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
}

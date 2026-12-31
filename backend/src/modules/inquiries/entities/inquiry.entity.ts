import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Property } from '../../properties/entities/property.entity';

export enum InquiryStatus {
  NEW = 'new',
  ANSWERED = 'answered',
  CLOSED = 'closed',
}

@Entity('inquiries')
export class Inquiry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => Property, { nullable: false, onDelete: 'CASCADE' })
  property: Property;

  @Column('varchar', { length: 100 })
  senderName: string;

  @Column('varchar', { length: 255 })
  senderEmail: string;

  @Column('text')
  message: string;

  @Column('enum', { enum: InquiryStatus, default: InquiryStatus.NEW })
  status: InquiryStatus;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
}

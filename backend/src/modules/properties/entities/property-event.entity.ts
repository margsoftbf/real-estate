import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Property } from './property.entity';

export enum PropertyEventType {
  CREATED = 'created',
  UPDATED = 'updated',
  REMOVED = 'removed',
  BLOCKED = 'blocked',
  UNBLOCKED = 'unblocked',
}

export type PropertyChanges = Record<string, { from: unknown; to: unknown }>;

@Entity('property_events')
export class PropertyEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  propertyId: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  property: Property;

  @Column('uuid', { nullable: true })
  actorId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  actor: User | null;

  @Column('enum', { enum: PropertyEventType })
  type: PropertyEventType;

  @Column('jsonb', { default: {} })
  changes: PropertyChanges;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
}

import {
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Property } from './property.entity';

@Entity('saved_properties')
export class SavedProperty {
  @PrimaryColumn('uuid')
  userId: string;

  @PrimaryColumn('uuid')
  @Index()
  propertyId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  property: Property;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
}

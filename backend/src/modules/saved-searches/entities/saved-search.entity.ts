import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum SearchPage {
  RENT = 'rent',
  BUY = 'buy',
}

@Entity('saved_searches')
export class SavedSearch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column('varchar', { length: 100 })
  name: string;

  @Column('enum', { enum: SearchPage })
  page: SearchPage;

  @Column('varchar', { length: 1000 })
  queryString: string;

  @Column({ default: false })
  alertsEnabled: boolean;

  @Column('timestamp with time zone', { default: () => 'now()' })
  checkedAt: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
}

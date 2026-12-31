import { UserRole } from '../../users/entities/user.entity';
import {
  PropertyChanges,
  PropertyEventType,
} from '../entities/property-event.entity';

export class PropertyEventResponseDto {
  id: string;
  type: PropertyEventType;
  changes: PropertyChanges;
  actorRole: UserRole | null;
  createdAt: Date;
}

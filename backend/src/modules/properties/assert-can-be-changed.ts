import { ConflictException } from '@nestjs/common';
import { ExceptionConstants } from '../../exceptions';
import {
  Property,
  PropertyAvailabilityStatus,
} from './entities/property.entity';

export const assertCanBeChanged = (
  { type, blockReason, availabilityStatus }: Property,
  changes: Partial<Pick<Property, 'type' | 'isActive'>>,
): void => {
  if (changes.isActive && blockReason) {
    throw new ConflictException(
      ExceptionConstants.PropertyErrors.propertyBlocked,
    );
  }

  const hasNewType = changes.type !== undefined && changes.type !== type;

  if (
    availabilityStatus === PropertyAvailabilityStatus.RENTED &&
    (changes.isActive || hasNewType)
  ) {
    throw new ConflictException(
      ExceptionConstants.PropertyErrors.propertyRented,
    );
  }
};

import {
  PropertyAvailabilityStatus,
  PropertyFeatures,
  PropertyType,
} from '../../entities/property.entity';
import { PropertyInterestDto } from './property-interest.response.dto';
import { PaginatedResponse } from '../../../../shared/types/base.dto';

export class PropertyLandlordReadManyDto {
  slug: string;
  type: PropertyType;
  price: number;
  city: string;
  country: string;
  title: string | null;
  photos: string[];
  features: PropertyFeatures | null;
  isPopular: boolean;
  isActive: boolean;
  availabilityStatus: PropertyAvailabilityStatus;
  blockReason: string | null;
  interest: PropertyInterestDto;
  createdAt: Date;
  updatedAt: Date;
}

export class PropertyLandlordReadManyResponseDto extends PaginatedResponse {
  data: PropertyLandlordReadManyDto[];
}

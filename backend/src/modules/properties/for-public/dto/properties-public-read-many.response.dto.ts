import { PropertyFeatures, PropertyType } from '../../entities/property.entity';
import { PaginatedResponse } from '../../../../shared/types/base.dto';

export class PropertyPublicReadManyDto {
  slug: string;
  type: PropertyType;
  price: number;
  city: string;
  country: string;
  title: string | null;
  photos: string[];
  description: string | null;
  features: PropertyFeatures | null;
  isPopular: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class PropertyPublicReadManyResponseDto extends PaginatedResponse {
  data: PropertyPublicReadManyDto[];
}

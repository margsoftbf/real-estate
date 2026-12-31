import {
  PropertyFeatures,
  PropertyPriceHistory,
  PropertyType,
} from '../../entities/property.entity';

class PropertyOwnerDto {
  firstName: string | null;

  lastName: string | null;

  email: string;

  phoneNumber: string | null;

  avatarUrl: string | null;
}

export class PropertiesPublicReadOneResponseDto {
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

  latitude: number | null;

  longitude: number | null;

  priceHistory: PropertyPriceHistory[];

  createdAt: Date;

  updatedAt: Date;

  owner: PropertyOwnerDto;
}

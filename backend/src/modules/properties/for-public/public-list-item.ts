import { Property } from '../entities/property.entity';
import { PropertyPublicReadManyDto } from './dto/properties-public-read-many.response.dto';

export const toPublicListItem = (
  property: Property,
): PropertyPublicReadManyDto => ({
  slug: property.slug,
  type: property.type,
  price: property.price,
  city: property.city,
  country: property.country,
  title: property.title,
  photos: property.photos,
  description: property.description,
  features: property.features,
  isPopular: property.isPopular,
  createdAt: property.createdAt,
  updatedAt: property.updatedAt,
});

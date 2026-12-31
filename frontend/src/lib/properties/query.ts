import { PropertyType } from '@/types/properties/public-types';
import { toFilterParam } from './filters';

export interface PropertyFilters {
  [key: string]: string | number | boolean | null | undefined;
  type?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  minBedrooms?: number;
  maxBedrooms?: number;
  minBathrooms?: number;
  maxBathrooms?: number;
  minArea?: number;
  maxArea?: number;
  minParkingSpaces?: number;
  maxParkingSpaces?: number;
  minYearBuilt?: number;
  maxYearBuilt?: number;
  homeType?: 'house' | 'condo' | 'apartment' | 'townhouse' | 'studio';
  laundry?: 'in-unit' | 'shared' | 'none';
  heating?: 'central' | 'electric' | 'gas' | 'oil' | 'none';
  furnished?: boolean;
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  balcony?: boolean;
  garden?: boolean;
  garage?: boolean;
  elevator?: boolean;
  airConditioning?: boolean;
  dishwasher?: boolean;
  washerDryer?: boolean;
  internet?: boolean;
  cable?: boolean;
  isPopular?: boolean;
  isActive?: boolean;
}

export type PropertySearchType = 'rent' | 'buy';

export interface PropertyQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  search?: string;
  filters?: PropertyFilters;
}

export const buildPropertyQueryString = (query: PropertyQuery): string => {
  const searchParams = new URLSearchParams();

  if (query.page) searchParams.append('page', query.page.toString());
  if (query.limit) searchParams.append('limit', query.limit.toString());
  if (query.sortBy) searchParams.append('sortBy', query.sortBy);
  if (query.search) searchParams.append('search', query.search);

  Object.entries(query.filters ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(...toFilterParam(key, value));
    }
  });

  return searchParams.toString();
};

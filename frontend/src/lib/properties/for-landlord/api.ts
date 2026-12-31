import { BaseApiClient } from '@/lib/base-api';
import { BasePaginatedResponse } from '@/types/api';
import { PropertyEventDto } from '../history';
import { buildPropertyQueryString, PropertyQuery } from '../query';
import {
  PropertyType,
  PropertyFeatures,
  PropertyPriceHistory,
} from '@/types/properties/public-types';

class PropertiesLandlordApi extends BaseApiClient {
  private readonly baseEndpoint = '/landlord/properties';

  async create(data: PropertyLandlordCreateDto): Promise<PropertyLandlordDto> {
    return this.request<PropertyLandlordDto>(this.baseEndpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async findAll(
    query: PropertyQuery = {}
  ): Promise<BasePaginatedResponse<PropertyLandlordDto>> {
    const queryString = buildPropertyQueryString(query);
    const endpoint = `${this.baseEndpoint}${queryString ? `?${queryString}` : ''}`;

    return this.request<BasePaginatedResponse<PropertyLandlordDto>>(endpoint);
  }

  async getStats(): Promise<PropertyLandlordStats> {
    return this.request<PropertyLandlordStats>(`${this.baseEndpoint}/stats`);
  }

  async findOne(slug: string): Promise<PropertyLandlordDto> {
    return this.request<PropertyLandlordDto>(`${this.baseEndpoint}/${slug}`);
  }

  async findHistory(slug: string): Promise<PropertyEventDto[]> {
    return this.request<PropertyEventDto[]>(
      `${this.baseEndpoint}/${slug}/history`
    );
  }

  async update(
    slug: string,
    data: PropertyLandlordUpdateRequest
  ): Promise<PropertyLandlordDto> {
    return this.request<PropertyLandlordDto>(`${this.baseEndpoint}/${slug}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async remove(slug: string): Promise<void> {
    return this.request<void>(`${this.baseEndpoint}/${slug}`, {
      method: 'DELETE',
    });
  }
}

export const propertiesLandlordApi = new PropertiesLandlordApi();

export interface PropertyLandlordCreateDto {
  slug?: string;
  type: PropertyType;
  price: number;
  city: string;
  country: string;
  title?: string;
  photos?: string[];
  description?: string;
  features?: PropertyFeatures;
  isPopular?: boolean;
  isActive?: boolean;
  latitude?: number;
  longitude?: number;
  priceChangeReason?: string;
}

export type PropertyLandlordUpdateDto = Partial<PropertyLandlordCreateDto>;

export type PropertyLandlordUpdateRequest = Omit<
  PropertyLandlordUpdateDto,
  'latitude' | 'longitude'
> & {
  latitude?: number | null;
  longitude?: number | null;
};

export interface PropertyLandlordStats {
  totalCount: number;
  rentCount: number;
  saleCount: number;
  activeCount: number;
  activeRentCount: number;
  averagePrice: number | null;
  averageRent: number | null;
}

export interface PropertyInterestDto {
  saved: number;
  inquiries: number;
  applications: number;
}

export type AvailabilityStatus = 'available' | 'rented' | 'archived';

export interface PropertyLandlordDto {
  slug: string;
  type: PropertyType;
  price: number;
  city: string;
  country: string;
  title: string | null;
  photos: string[];
  description: string | null;
  latitude: number;
  longitude: number;
  features: PropertyFeatures | null;
  priceHistory: PropertyPriceHistory[];
  isPopular: boolean;
  isActive: boolean;
  availabilityStatus: AvailabilityStatus;
  blockReason: string | null;
  interest?: PropertyInterestDto;
  createdAt: string;
  updatedAt: string;
}

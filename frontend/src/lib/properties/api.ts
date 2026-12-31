import { BaseApiClient } from '@/lib/base-api';
import { BasePaginatedResponse } from '@/types/api';
import {
  PropertyPublicDto,
  PropertyPublicListItemDto,
} from '@/types/properties/public-types';
import {
  buildPropertyQueryString,
  PropertyQuery,
  PropertySearchType,
} from './query';

type PropertiesPage = BasePaginatedResponse<PropertyPublicListItemDto>;

class PropertiesApi extends BaseApiClient {
  async findAll(query: PropertyQuery): Promise<PropertiesPage> {
    return this.request(`/properties?${buildPropertyQueryString(query)}`);
  }

  async findByType(
    type: PropertySearchType,
    query: PropertyQuery
  ): Promise<PropertiesPage> {
    return this.request(
      `/properties/${type}?${buildPropertyQueryString(query)}`
    );
  }

  async findBySlug(slug: string): Promise<PropertyPublicDto> {
    return this.request(`/properties/${slug}`);
  }
}

export const propertiesApi = new PropertiesApi();

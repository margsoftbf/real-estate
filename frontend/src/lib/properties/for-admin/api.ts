import { BaseApiClient } from '@/lib/base-api';
import { BasePaginatedResponse } from '@/types/api';
import { AvailabilityStatus } from '../for-landlord/api';
import { PropertyEventDto } from '../history';
import { PropertyType } from '@/types/properties';
import { buildPropertyQueryString, PropertyQuery } from '../query';

export interface PropertyAdminDto {
  id: string;
  slug: string;
  type: PropertyType;
  title: string | null;
  city: string;
  country: string;
  isActive: boolean;
  availabilityStatus: AvailabilityStatus;
  blockReason: string | null;
  owner: { email: string } | null;
}

class PropertiesAdminApi extends BaseApiClient {
  private readonly baseEndpoint = '/admin/properties';

  async findAll(
    query: PropertyQuery
  ): Promise<BasePaginatedResponse<PropertyAdminDto>> {
    return this.request(
      `${this.baseEndpoint}?${buildPropertyQueryString(query)}`
    );
  }

  async findHistory(id: string): Promise<PropertyEventDto[]> {
    return this.request(`${this.baseEndpoint}/${id}/history`);
  }

  async block(id: string, reason: string): Promise<void> {
    await this.request(`${this.baseEndpoint}/${id}/block`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
  }

  async unblock(id: string): Promise<void> {
    await this.request(`${this.baseEndpoint}/${id}/block`, {
      method: 'DELETE',
    });
  }
}

export const propertiesAdminApi = new PropertiesAdminApi();

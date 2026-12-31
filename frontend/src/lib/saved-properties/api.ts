import { BaseApiClient } from '@/lib/base-api';
import { PropertyPublicListItemDto } from '@/types/properties';

class SavedPropertiesApi extends BaseApiClient {
  async findAll(): Promise<PropertyPublicListItemDto[]> {
    return this.request('/tenant/saved-properties');
  }

  async save(slug: string): Promise<void> {
    await this.request(`/tenant/saved-properties/${slug}`, { method: 'PUT' });
  }

  async remove(slug: string): Promise<void> {
    await this.request(`/tenant/saved-properties/${slug}`, {
      method: 'DELETE',
    });
  }
}

export const savedPropertiesApi = new SavedPropertiesApi();

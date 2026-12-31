import { BaseApiClient } from '@/lib/base-api';
import { SavedSearchCreateDto, SavedSearchDto } from './types';

class SavedSearchesApi extends BaseApiClient {
  async findAll(): Promise<SavedSearchDto[]> {
    return this.request('/tenant/saved-searches');
  }

  async create(data: SavedSearchCreateDto): Promise<void> {
    await this.request('/tenant/saved-searches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async setAlerts(id: string, alertsEnabled: boolean): Promise<void> {
    await this.request(`/tenant/saved-searches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ alertsEnabled }),
    });
  }

  async remove(id: string): Promise<void> {
    await this.request(`/tenant/saved-searches/${id}`, { method: 'DELETE' });
  }
}

export const savedSearchesApi = new SavedSearchesApi();

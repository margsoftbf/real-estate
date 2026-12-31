import { BaseApiClient } from '@/lib/base-api';
import { buildPaginatedQueryString } from '@/lib/paginated-query';
import { BasePaginatedResponse } from '@/types/api';
import {
  ApplicationsQuery,
  ApplicationStatus,
  LandlordApplicationDto,
  TenantApplicationCreateDto,
  TenantApplicationDto,
  VisitorApplicationCreateDto,
} from './types';

class ApplicationsApi extends BaseApiClient {
  async createAsVisitor(data: VisitorApplicationCreateDto): Promise<void> {
    await this.request('/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createAsTenant(data: TenantApplicationCreateDto): Promise<void> {
    await this.request('/tenant/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async findForTenant(
    query: ApplicationsQuery
  ): Promise<BasePaginatedResponse<TenantApplicationDto>> {
    return this.request(
      `/tenant/applications?${buildPaginatedQueryString(query)}`
    );
  }

  async withdraw(slug: string): Promise<void> {
    await this.request(`/tenant/applications/${slug}/withdraw`, {
      method: 'POST',
    });
  }

  async findForLandlord(
    query: ApplicationsQuery
  ): Promise<BasePaginatedResponse<LandlordApplicationDto>> {
    return this.request(
      `/landlord/applications?${buildPaginatedQueryString(query)}`
    );
  }

  async endRental(slug: string): Promise<void> {
    await this.request(`/landlord/applications/${slug}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCurrentRenter: false }),
    });
  }

  async updateStatus(slug: string, status: ApplicationStatus): Promise<void> {
    await this.request(`/landlord/applications/${slug}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }
}

export const applicationsApi = new ApplicationsApi();

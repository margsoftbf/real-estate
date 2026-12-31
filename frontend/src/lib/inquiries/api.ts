import { BaseApiClient } from '@/lib/base-api';
import { buildPaginatedQueryString } from '@/lib/paginated-query';
import { BasePaginatedResponse } from '@/types/api';
import {
  InquiriesQuery,
  InquiryCreateDto,
  InquiryStatus,
  LandlordInquiryDto,
} from './types';

class InquiriesApi extends BaseApiClient {
  async create(data: InquiryCreateDto): Promise<void> {
    await this.request('/inquiries', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async findForLandlord(
    query: InquiriesQuery
  ): Promise<BasePaginatedResponse<LandlordInquiryDto>> {
    return this.request(
      `/landlord/inquiries?${buildPaginatedQueryString(query)}`
    );
  }

  async updateStatus(id: string, status: InquiryStatus): Promise<void> {
    await this.request(`/landlord/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }
}

export const inquiriesApi = new InquiriesApi();

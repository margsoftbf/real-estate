import { InquiriesQuery } from './types';

export const inquiryQueryKeys = {
  all: ['inquiries'] as const,
  landlord: (query: InquiriesQuery) =>
    [...inquiryQueryKeys.all, 'landlord', query] as const,
};

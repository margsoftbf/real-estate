import { ApplicationsQuery } from './types';

export const applicationQueryKeys = {
  all: ['applications'] as const,
  tenant: (query: ApplicationsQuery) =>
    [...applicationQueryKeys.all, 'tenant', query] as const,
  landlord: (query: ApplicationsQuery) =>
    [...applicationQueryKeys.all, 'landlord', query] as const,
};

import { PropertyQuery, PropertySearchType } from './query';

export const propertyQueryKeys = {
  all: ['properties'] as const,
  lists: () => [...propertyQueryKeys.all, 'list'] as const,
  list: (filters: Record<string, unknown>) =>
    [...propertyQueryKeys.lists(), filters] as const,
  byType: (type: PropertySearchType, query: PropertyQuery) =>
    [...propertyQueryKeys.all, type, query] as const,

  landlord: {
    all: () => [...propertyQueryKeys.all, 'landlord'] as const,
    lists: () => [...propertyQueryKeys.landlord.all(), 'list'] as const,
    list: (filters: Record<string, unknown>) =>
      [...propertyQueryKeys.landlord.lists(), filters] as const,
    details: () => [...propertyQueryKeys.landlord.all(), 'detail'] as const,
    detail: (slug: string) =>
      [...propertyQueryKeys.landlord.details(), slug] as const,
    stats: () => [...propertyQueryKeys.landlord.all(), 'stats'] as const,
    history: (slug: string) =>
      [...propertyQueryKeys.landlord.all(), 'history', slug] as const,
  },

  admin: {
    all: () => [...propertyQueryKeys.all, 'admin'] as const,
    list: (query: PropertyQuery) =>
      [...propertyQueryKeys.admin.all(), 'list', query] as const,
    history: (id: string) =>
      [...propertyQueryKeys.admin.all(), 'history', id] as const,
  },
};

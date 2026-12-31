import { useQuery } from '@tanstack/react-query';
import { propertiesApi } from '@/lib/properties/api';
import { PropertyQuery, PropertySearchType } from '@/lib/properties/query';
import { propertyQueryKeys } from '@/lib/properties/query-keys';

export interface UsePropertiesQueryOptions extends PropertyQuery {
  enabled?: boolean;
}

export const usePropertySearch = (
  type: PropertySearchType,
  { enabled = true, ...params }: UsePropertiesQueryOptions
) => {
  const query = useQuery({
    queryKey: propertyQueryKeys.byType(type, params),
    queryFn: () => propertiesApi.findByType(type, params),
    enabled,
  });

  return {
    ...query,
    properties: query.data?.data ?? [],
    totalPages: query.data?.meta.totalPages ?? 1,
  };
};

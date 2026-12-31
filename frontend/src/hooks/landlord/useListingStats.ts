import { useQuery } from '@tanstack/react-query';
import {
  propertiesLandlordApi,
  PropertyLandlordStats,
} from '@/lib/properties/for-landlord/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';

const STATS_STALE_TIME_MS = 5 * 60 * 1000;

const EMPTY_STATS: PropertyLandlordStats = {
  totalCount: 0,
  rentCount: 0,
  saleCount: 0,
  activeCount: 0,
  activeRentCount: 0,
  averagePrice: null,
  averageRent: null,
};

export const useListingStats = (enabled = true) => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: propertyQueryKeys.landlord.stats(),
    queryFn: () => propertiesLandlordApi.getStats(),
    enabled,
    staleTime: STATS_STALE_TIME_MS,
  });

  return { stats: data ?? EMPTY_STATS, isLoading, isError, refetch };
};

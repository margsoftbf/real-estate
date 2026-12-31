import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { savedPropertiesApi } from '@/lib/saved-properties/api';
import { savedPropertyQueryKeys } from '@/lib/saved-properties/query-keys';

export const useSavedProperties = () => {
  const { status } = useSession();

  return useQuery({
    queryKey: savedPropertyQueryKeys.all,
    queryFn: () => savedPropertiesApi.findAll(),
    enabled: status === 'authenticated',
  });
};

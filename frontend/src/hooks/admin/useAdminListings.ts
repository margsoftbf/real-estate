import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLastPageFallback } from '@/hooks/useLastPageFallback';
import { useToast } from '@/contexts/ToastContext';
import {
  propertiesAdminApi,
  PropertyAdminDto,
} from '@/lib/properties/for-admin/api';
import { PropertyQuery } from '@/lib/properties/query';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import type { ApiError } from '@/types/api';

const PAGE_SIZE = 20;

export type AdminListingsTab = 'all' | 'active' | 'inactive';

const IS_ACTIVE_FILTERS: Record<AdminListingsTab, boolean | undefined> = {
  all: undefined,
  active: true,
  inactive: false,
};

export const useAdminListings = () => {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<AdminListingsTab>('all');
  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const query: PropertyQuery = {
    page,
    limit: PAGE_SIZE,
    search: appliedSearch,
    filters: { isActive: IS_ACTIVE_FILTERS[activeTab] },
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: propertyQueryKeys.admin.list(query),
    queryFn: () => propertiesAdminApi.findAll(query),
  });

  useLastPageFallback(page, data?.meta.totalPages, setPage);

  const unblocking = useMutation<void, ApiError, PropertyAdminDto>({
    mutationFn: ({ id }) => propertiesAdminApi.unblock(id),
    onSuccess: () => showSuccess('Listing unblocked'),
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: propertyQueryKeys.all }),
  });

  const changeTab = (tab: AdminListingsTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setAppliedSearch(searchText.trim());
    setPage(1);
  };

  return {
    listings: data?.data ?? [],
    totalPages: data?.meta.totalPages ?? 0,
    page,
    setPage,
    activeTab,
    changeTab,
    searchText,
    setSearchText,
    submitSearch,
    isLoading,
    isError,
    refetch,
    unblock: unblocking.mutate,
    isUnblocking: unblocking.isPending,
  };
};

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import { savedSearchesApi } from '@/lib/saved-searches/api';
import { savedSearchQueryKeys } from '@/lib/saved-searches/query-keys';
import { SavedSearchDto } from '@/lib/saved-searches/types';
import type { ApiError } from '@/types/api';

export const useSavedSearches = () => {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [searchToDelete, setSearchToDelete] = useState<SavedSearchDto | null>(
    null
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: savedSearchQueryKeys.all,
    queryFn: () => savedSearchesApi.findAll(),
  });

  const deletion = useMutation<void, ApiError, string>({
    mutationFn: (id) => savedSearchesApi.remove(id),
    onSuccess: () => showSuccess('Search deleted'),
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: savedSearchQueryKeys.all }),
  });

  const alerts = useMutation<void, ApiError, SavedSearchDto>({
    mutationFn: ({ id, alertsEnabled }) =>
      savedSearchesApi.setAlerts(id, !alertsEnabled),
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: savedSearchQueryKeys.all }),
  });

  const confirmDeletion = () => {
    if (searchToDelete) {
      deletion.mutate(searchToDelete.id);
    }
  };

  return {
    searches: data ?? [],
    isLoading,
    isError,
    refetch,
    toggleAlerts: alerts.mutate,
    isTogglingAlerts: alerts.isPending,
    searchToDelete,
    askForDeletion: setSearchToDelete,
    cancelDeletion: () => setSearchToDelete(null),
    confirmDeletion,
    isDeleting: deletion.isPending,
  };
};

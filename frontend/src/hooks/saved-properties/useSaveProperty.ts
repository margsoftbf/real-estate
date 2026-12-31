import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import { savedPropertiesApi } from '@/lib/saved-properties/api';
import { savedPropertyQueryKeys } from '@/lib/saved-properties/query-keys';
import type { ApiError } from '@/types/api';
import { PropertyPublicListItemDto } from '@/types/properties';
import { useSavedProperties } from './useSavedProperties';

export const useSaveProperty = (property: PropertyPublicListItemDto) => {
  const { slug } = property;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showError } = useToast();
  const { status } = useSession();
  const { data: savedProperties, isLoading } = useSavedProperties();
  const isSaved =
    savedProperties?.some((saved) => saved.slug === slug) ?? false;

  const setSavedInCache = (shouldSave: boolean) =>
    queryClient.setQueryData<PropertyPublicListItemDto[]>(
      savedPropertyQueryKeys.all,
      (current = []) => {
        const others = current.filter((saved) => saved.slug !== slug);

        return shouldSave ? [property, ...others] : others;
      }
    );

  const change = useMutation<void, ApiError, boolean>({
    mutationKey: savedPropertyQueryKeys.all,
    // Requests run one by one, so a quick save and remove reach the API in order.
    scope: { id: 'saved-properties' },
    mutationFn: (shouldSave) =>
      shouldSave
        ? savedPropertiesApi.save(slug)
        : savedPropertiesApi.remove(slug),
    onMutate: async (shouldSave) => {
      await queryClient.cancelQueries({ queryKey: savedPropertyQueryKeys.all });
      setSavedInCache(shouldSave);
    },
    onError: (error, shouldSave) => {
      setSavedInCache(!shouldSave);
      showError(error.message);
    },
    onSettled: () => {
      const pendingChanges = queryClient.isMutating({
        mutationKey: savedPropertyQueryKeys.all,
      });

      // Refetching during another change would undo its optimistic update.
      if (pendingChanges === 1) {
        queryClient.invalidateQueries({ queryKey: savedPropertyQueryKeys.all });
      }
    },
  });

  const toggle = () => {
    if (status === 'unauthenticated') {
      router.push({ pathname: '/login', query: { returnTo: router.asPath } });
      return;
    }

    change.mutate(!isSaved);
  };

  return {
    isSaved,
    isDisabled: status === 'loading' || isLoading,
    toggle,
  };
};

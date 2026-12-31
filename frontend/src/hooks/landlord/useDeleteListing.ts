import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import {
  propertiesLandlordApi,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { BasePaginatedResponse } from '@/types/api';

type ListingsPage = BasePaginatedResponse<PropertyLandlordDto>;

export const useDeleteListing = (onDeleted: () => void) => {
  const queryClient = useQueryClient();
  const { showError } = useToast();

  return useMutation({
    mutationFn: (slug: string) => propertiesLandlordApi.remove(slug),
    onMutate: async (slug) => {
      await queryClient.cancelQueries({
        queryKey: propertyQueryKeys.landlord.all(),
      });

      const listsKey = { queryKey: propertyQueryKeys.landlord.lists() };
      const previousLists = queryClient.getQueriesData<ListingsPage>(listsKey);

      queryClient.setQueriesData<ListingsPage>(
        listsKey,
        (page) =>
          page && {
            ...page,
            data: page.data.filter((property) => property.slug !== slug),
          }
      );

      return { previousLists };
    },
    onSuccess: onDeleted,
    onError: (_error, _slug, context) => {
      showError('Failed to delete the property. Please try again.');
      context?.previousLists.forEach(([queryKey, page]) => {
        queryClient.setQueryData(queryKey, page);
      });
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: propertyQueryKeys.all }),
  });
};

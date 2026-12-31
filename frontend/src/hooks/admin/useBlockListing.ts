import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import { propertiesAdminApi } from '@/lib/properties/for-admin/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import type { ApiError } from '@/types/api';
import {
  BlockListingFormData,
  blockListingSchema,
} from '@/validation/blockListingValidation';

export const useBlockListing = (id: string, onBlocked: () => void) => {
  const queryClient = useQueryClient();
  const { showSuccess } = useToast();

  const form = useForm<BlockListingFormData>({
    resolver: zodResolver(blockListingSchema),
    defaultValues: { reason: '' },
  });

  const blocking = useMutation<void, ApiError, BlockListingFormData>({
    mutationFn: ({ reason }) => propertiesAdminApi.block(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: propertyQueryKeys.all });
      showSuccess('Listing blocked');
      onBlocked();
    },
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit((data) => blocking.mutate(data)),
    isPending: blocking.isPending,
    error: blocking.error?.message,
  };
};

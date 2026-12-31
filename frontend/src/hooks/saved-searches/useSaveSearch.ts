import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import { savedSearchesApi } from '@/lib/saved-searches/api';
import { savedSearchQueryKeys } from '@/lib/saved-searches/query-keys';
import { SavedSearchCreateDto } from '@/lib/saved-searches/types';
import type { ApiError } from '@/types/api';
import {
  SavedSearchFormData,
  savedSearchSchema,
} from '@/validation/savedSearchValidation';

export const useSaveSearch = (
  { name, page, queryString }: SavedSearchCreateDto,
  onSaved: () => void
) => {
  const queryClient = useQueryClient();
  const { showSuccess } = useToast();

  const form = useForm<SavedSearchFormData>({
    resolver: zodResolver(savedSearchSchema),
    defaultValues: { name },
  });

  const creation = useMutation<void, ApiError, SavedSearchFormData>({
    mutationFn: (data) =>
      savedSearchesApi.create({ name: data.name, page, queryString }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: savedSearchQueryKeys.all });
      showSuccess('Search saved');
      onSaved();
    },
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit((data) => creation.mutate(data)),
    isPending: creation.isPending,
    error: creation.error?.message,
  };
};

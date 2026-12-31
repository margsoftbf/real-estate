import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/hooks/auth/useUser';
import { applicationsApi } from '@/lib/applications/api';
import { applicationQueryKeys } from '@/lib/applications/query-keys';
import type { ApiError } from '@/types/api';
import { PropertyPublicDto } from '@/types/properties';
import { isPropertyOwner } from '@/utils/isPropertyOwner';
import {
  ApplicationFormData,
  applicationSchema,
  signedInApplicationSchema,
} from '@/validation/applicationValidation';

const EMPTY_FORM: ApplicationFormData = {
  applicantName: '',
  applicantEmail: '',
  applicantPhone: '',
  preferredMoveInDate: '',
  message: '',
};

export const useApplyForProperty = (property: PropertyPublicDto) => {
  const queryClient = useQueryClient();
  const { status } = useSession();
  const { data: user, isLoading } = useUser();
  const isSignedIn = status === 'authenticated';

  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(
      isSignedIn ? signedInApplicationSchema : applicationSchema
    ),
    defaultValues: EMPTY_FORM,
  });

  const application = useMutation<void, ApiError, ApplicationFormData>({
    mutationFn: (data) => {
      const details = {
        propertySlug: property.slug,
        message: data.message || undefined,
        preferredMoveInDate: data.preferredMoveInDate || undefined,
      };

      if (isSignedIn) {
        return applicationsApi.createAsTenant(details);
      }

      return applicationsApi.createAsVisitor({
        ...details,
        applicantName: data.applicantName,
        applicantEmail: data.applicantEmail,
        applicantPhone: data.applicantPhone || undefined,
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: applicationQueryKeys.all }),
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit((data) => application.mutate(data)),
    isUserLoading: isLoading,
    isOwner: isPropertyOwner(user, property),
    isSignedIn,
    isPending: application.isPending,
    isSent: application.isSuccess,
    error: application.error?.message,
  };
};

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useUser } from '@/hooks/auth/useUser';
import { inquiriesApi } from '@/lib/inquiries/api';
import type { ApiError } from '@/types/api';
import { PropertyPublicDto } from '@/types/properties';
import { isPropertyOwner } from '@/utils/isPropertyOwner';
import { InquiryFormData, inquirySchema } from '@/validation/inquiryValidation';

export const useAskOwner = (property: PropertyPublicDto) => {
  const { data: user, isLoading } = useUser();

  const form = useForm<InquiryFormData>({
    resolver: zodResolver(inquirySchema),
    values: {
      senderName: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
      senderEmail: user?.email ?? '',
      message: '',
    },
    resetOptions: { keepDirtyValues: true },
  });

  const inquiry = useMutation<void, ApiError, InquiryFormData>({
    mutationFn: (data) =>
      inquiriesApi.create({ propertySlug: property.slug, ...data }),
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit((data) => inquiry.mutate(data)),
    isUserLoading: isLoading,
    isOwner: isPropertyOwner(user, property),
    isPending: inquiry.isPending,
    isSent: inquiry.isSuccess,
    error: inquiry.error?.message,
  };
};

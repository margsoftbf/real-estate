import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/auth/api';
import type { ApiError } from '@/types/api';
import {
  ForgotPasswordFormData,
  forgotPasswordSchema,
} from '@/validation/loginValidation';

export const useForgotPassword = () => {
  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const resetRequest = useMutation<void, ApiError, ForgotPasswordFormData>({
    mutationFn: (data) => authApi.forgotPassword(data),
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit((data) => resetRequest.mutate(data)),
    isPending: resetRequest.isPending,
    isSent: resetRequest.isSuccess,
    isError: resetRequest.isError,
    error: resetRequest.error?.message,
  };
};

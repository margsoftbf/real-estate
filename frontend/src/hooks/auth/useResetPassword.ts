import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/auth/api';
import type { ApiError, ResetPasswordRequest } from '@/types/api';
import {
  ResetPasswordFormData,
  resetPasswordSchema,
} from '@/validation/registerValidation';
import { usePasswordChangedSignOut } from './usePasswordChangedSignOut';
import { useResetToken } from './useResetToken';

const INVALID_RESET_TOKEN_CODE = 60_003;

export const useResetPassword = () => {
  const { token, isReading } = useResetToken();
  const signOutAfterChange = usePasswordChangedSignOut();

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const reset = useMutation<void, ApiError, ResetPasswordRequest>({
    mutationFn: (data) => authApi.resetPassword(data),
    // The browser may still hold a session that the new password has ended.
    onSuccess: signOutAfterChange,
  });

  const submit = form.handleSubmit(({ password }) => {
    if (!token) return;

    reset.mutate({ token, password });
  });

  // An error of the previous link says nothing about a link opened later.
  const error = reset.variables?.token === token ? reset.error : null;

  return {
    register: form.register,
    errors: form.formState.errors,
    submit,
    isReadingLink: isReading,
    isLinkInvalid: token === null || error?.code === INVALID_RESET_TOKEN_CODE,
    isPending: reset.isPending || reset.isSuccess,
    isError: !!error,
    error: error?.message,
  };
};

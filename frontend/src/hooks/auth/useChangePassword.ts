import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/auth/api';
import type { ApiError, ChangePasswordRequest } from '@/types/api';
import {
  ChangePasswordFormData,
  changePasswordSchema,
} from '@/validation/registerValidation';
import { usePasswordChangedSignOut } from './usePasswordChangedSignOut';

export const useChangePassword = () => {
  const signOutAfterChange = usePasswordChangedSignOut();
  const form = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  const change = useMutation<void, ApiError, ChangePasswordRequest>({
    mutationFn: (data) => authApi.changePassword(data),
    onSuccess: signOutAfterChange,
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    submit: form.handleSubmit(({ currentPassword, password }) =>
      change.mutate({ currentPassword, password })
    ),
    isPending: change.isPending || change.isSuccess,
    error: change.error?.message,
  };
};

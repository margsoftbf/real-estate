import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/router';
import { signIn, SignInResponse } from 'next-auth/react';
import { useToast } from '@/contexts/ToastContext';
import type { LoginRequest } from '@/types/api';
import { getSafeReturnPath } from '@/utils/returnPath';

interface LoginError extends Error {
  message: string;
}

export const useLogin = () => {
  const router = useRouter();
  const { showSuccess } = useToast();

  return useMutation<SignInResponse, LoginError, LoginRequest>({
    mutationFn: async (credentials: LoginRequest) => {
      const result = await signIn('credentials', {
        email: credentials.email,
        password: credentials.password,
        redirect: false,
      });

      if (result?.error) {
        switch (result.error) {
          case 'CredentialsSignin':
            throw new Error(
              'Invalid email or password. Please check your credentials and try again.'
            );
          case 'Callback':
            throw new Error(
              'Authentication service temporarily unavailable. Please try again later.'
            );
          default:
            throw new Error('Login failed. Please try again.');
        }
      }

      if (!result?.ok) {
        throw new Error('Login failed. Please try again.');
      }

      return result;
    },
    onSuccess: () => {
      showSuccess('Signed in successfully.');
      router.push(
        getSafeReturnPath(router.query.returnTo ?? router.query.callbackUrl)
      );
    },
  });
};

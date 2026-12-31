import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/router';
import { authApi } from '@/lib/auth/api';
import type { RegisterRequest } from '@/types/api';
import { REGISTERED_PATH } from './loginMessages';

export const useRegister = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: RegisterRequest) => {
      return authApi.register(data);
    },
    onSuccess: () => {
      router.push(REGISTERED_PATH);
    },
  });
};

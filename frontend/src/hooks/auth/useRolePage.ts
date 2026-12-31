import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { UserRole } from '@/types/types';
import { useUser } from './useUser';

export const useRolePage = (role: UserRole) => {
  const router = useRouter();
  const { data: user, isLoading, error, refetch } = useUser();
  const isOtherRole = !!user && user.role !== role;

  useEffect(() => {
    if (isOtherRole) {
      router.replace('/dashboard');
    }
  }, [isOtherRole, router]);

  return {
    user: isOtherRole ? undefined : user,
    isLoading,
    isError: !user && !!error,
    refetch,
  };
};

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLastPageFallback } from '@/hooks/useLastPageFallback';
import { useToast } from '@/contexts/ToastContext';
import { applicationsApi } from '@/lib/applications/api';
import { applicationQueryKeys } from '@/lib/applications/query-keys';
import { TenantApplicationDto } from '@/lib/applications/types';
import type { ApiError } from '@/types/api';

const PAGE_SIZE = 5;

export const useTenantApplications = () => {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [page, setPage] = useState(1);
  const [applicationToWithdraw, setApplicationToWithdraw] =
    useState<TenantApplicationDto | null>(null);
  const query = { page, limit: PAGE_SIZE };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: applicationQueryKeys.tenant(query),
    queryFn: () => applicationsApi.findForTenant(query),
  });

  useLastPageFallback(page, data?.meta.totalPages, setPage);

  const withdrawal = useMutation<void, ApiError, string>({
    mutationFn: (slug) => applicationsApi.withdraw(slug),
    onSuccess: () => showSuccess('Application withdrawn'),
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: applicationQueryKeys.all }),
  });

  const confirmWithdrawal = () => {
    if (applicationToWithdraw) {
      withdrawal.mutate(applicationToWithdraw.slug);
    }
  };

  return {
    applications: data?.data ?? [],
    totalPages: data?.meta.totalPages ?? 0,
    page,
    setPage,
    isLoading,
    isError,
    refetch,
    applicationToWithdraw,
    askForWithdrawal: setApplicationToWithdraw,
    cancelWithdrawal: () => setApplicationToWithdraw(null),
    confirmWithdrawal,
    isWithdrawing: withdrawal.isPending,
  };
};

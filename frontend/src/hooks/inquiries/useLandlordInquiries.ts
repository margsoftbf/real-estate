import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLastPageFallback } from '@/hooks/useLastPageFallback';
import { useToast } from '@/contexts/ToastContext';
import { inquiriesApi } from '@/lib/inquiries/api';
import { inquiryQueryKeys } from '@/lib/inquiries/query-keys';
import { InquiryStatus } from '@/lib/inquiries/types';
import type { ApiError } from '@/types/api';

const PAGE_SIZE = 10;

export type InquiryTab = InquiryStatus | 'all';

interface StatusChange {
  id: string;
  status: InquiryStatus;
}

export const useLandlordInquiries = () => {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<InquiryTab>('all');
  const [page, setPage] = useState(1);

  const query = {
    page,
    limit: PAGE_SIZE,
    status: activeTab === 'all' ? undefined : activeTab,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: inquiryQueryKeys.landlord(query),
    queryFn: () => inquiriesApi.findForLandlord(query),
  });
  useLastPageFallback(page, data?.meta.totalPages, setPage);

  const statusChange = useMutation<void, ApiError, StatusChange>({
    mutationFn: ({ id, status }) => inquiriesApi.updateStatus(id, status),
    onSuccess: (_result, { status }) =>
      showSuccess(`Message marked as ${status}`),
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: inquiryQueryKeys.all }),
  });

  const changeTab = (tab: InquiryTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  return {
    inquiries: data?.data ?? [],
    totalPages: data?.meta.totalPages ?? 0,
    page,
    setPage,
    activeTab,
    changeTab,
    isLoading,
    isError,
    refetch,
    changeStatus: statusChange.mutate,
    pendingChange: statusChange.isPending ? statusChange.variables : undefined,
  };
};

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLastPageFallback } from '@/hooks/useLastPageFallback';
import { useToast } from '@/contexts/ToastContext';
import { applicationsApi } from '@/lib/applications/api';
import { applicationQueryKeys } from '@/lib/applications/query-keys';
import {
  ApplicationStatus,
  LandlordApplicationDto,
} from '@/lib/applications/types';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import type { ApiError } from '@/types/api';
import { PropertyType } from '@/types/properties';

const PAGE_SIZE = 10;

export type ApplicationTab = ApplicationStatus | 'all';

export type ApplicationDecision =
  | ApplicationStatus.ACCEPTED
  | ApplicationStatus.REJECTED
  | 'end-rental';

const SUCCESS_MESSAGES = {
  [ApplicationStatus.ACCEPTED]: 'Application accepted',
  [ApplicationStatus.REJECTED]: 'Application rejected',
};

export interface PendingDecision {
  application: LandlordApplicationDto;
  decision: ApplicationDecision;
}

const getSuccessMessage = ({ application, decision }: PendingDecision) => {
  if (decision !== 'end-rental') {
    return SUCCESS_MESSAGES[decision];
  }

  return application.property.type === PropertyType.SELL
    ? 'Sale cancelled. The listing stays hidden until you publish it.'
    : 'Rental ended. The listing stays hidden until you publish it.';
};

export const useLandlordApplications = () => {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<ApplicationTab>('all');
  const [page, setPage] = useState(1);
  const [pendingDecision, setPendingDecision] =
    useState<PendingDecision | null>(null);

  const query = {
    page,
    limit: PAGE_SIZE,
    status: activeTab === 'all' ? undefined : activeTab,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: applicationQueryKeys.landlord(query),
    queryFn: () => applicationsApi.findForLandlord(query),
  });

  useLastPageFallback(page, data?.meta.totalPages, setPage);

  const decisionMutation = useMutation<void, ApiError, PendingDecision>({
    mutationFn: ({ application: { slug }, decision }) =>
      decision === 'end-rental'
        ? applicationsApi.endRental(slug)
        : applicationsApi.updateStatus(slug, decision),
    onSuccess: (_result, pending) => {
      showSuccess(getSuccessMessage(pending));
      queryClient.invalidateQueries({ queryKey: propertyQueryKeys.all });
    },
    onError: (error) => showError(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: applicationQueryKeys.all }),
  });

  const changeTab = (tab: ApplicationTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const confirmDecision = () => {
    if (pendingDecision) {
      decisionMutation.mutate(pendingDecision);
    }
  };

  return {
    applications: data?.data ?? [],
    totalPages: data?.meta.totalPages ?? 0,
    page,
    setPage,
    activeTab,
    changeTab,
    isLoading,
    isError,
    refetch,
    pendingDecision,
    askForDecision: setPendingDecision,
    cancelDecision: () => setPendingDecision(null),
    confirmDecision,
    isDeciding: decisionMutation.isPending,
  };
};

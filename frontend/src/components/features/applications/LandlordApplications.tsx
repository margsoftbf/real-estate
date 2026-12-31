import ConfirmDialog from '@/components/shared/ConfirmDialog';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import Pagination from '@/components/shared/Pagination';
import StatusTabs from '@/components/shared/StatusTabs';
import {
  ApplicationTab,
  PendingDecision,
  useLandlordApplications,
} from '@/hooks/applications/useLandlordApplications';
import { ApplicationStatus } from '@/lib/applications/types';
import { PropertyType } from '@/types/properties';
import LandlordApplicationItem from './LandlordApplicationItem';

const TABS: { id: ApplicationTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: ApplicationStatus.PENDING, label: 'Pending' },
  { id: ApplicationStatus.ACCEPTED, label: 'Accepted' },
  { id: ApplicationStatus.REJECTED, label: 'Rejected' },
];

const getDecisionDialog = ({ application, decision }: PendingDecision) => {
  const applicant = application.applicantName ?? 'this applicant';
  const isSale = application.property.type === PropertyType.SELL;

  if (decision === 'end-rental' && isSale) {
    return {
      title: 'Cancel sale',
      message: `Cancel the sale to ${applicant}? The listing stays hidden until you publish it again.`,
      confirmText: 'Cancel sale',
    };
  }

  if (decision === 'end-rental') {
    return {
      title: 'End rental',
      message: `End the rental with ${applicant}? The listing stays hidden until you publish it again.`,
      confirmText: 'End rental',
    };
  }

  if (decision === ApplicationStatus.ACCEPTED) {
    return {
      title: 'Accept application',
      message: `Accept the application from ${applicant}? The property will be marked as ${isSale ? 'sold' : 'rented'} and hidden from search.`,
      confirmText: 'Accept',
    };
  }

  return {
    title: 'Reject application',
    message: `Reject the application from ${applicant}?`,
    confirmText: 'Reject',
  };
};

const LandlordApplications = () => {
  const {
    applications,
    totalPages,
    page,
    setPage,
    activeTab,
    changeTab,
    isLoading,
    isError,
    refetch,
    pendingDecision,
    askForDecision,
    cancelDecision,
    confirmDecision,
    isDeciding,
  } = useLandlordApplications();

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return (
        <ErrorState error="Failed to load applications." onRetry={refetch} />
      );
    }

    if (applications.length === 0) {
      return (
        <p className="p-8 text-center text-gray-600">No applications found.</p>
      );
    }

    return (
      <ul className="divide-y divide-gray-100">
        {applications.map((application) => (
          <LandlordApplicationItem
            key={application.slug}
            application={application}
            isDisabled={isDeciding}
            onDecide={(decision) => askForDecision({ application, decision })}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="p-4 md:p-0 space-y-4 md:space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Applications</h1>

      <StatusTabs tabs={TABS} activeTab={activeTab} onChange={changeTab} />

      <div className="bg-white rounded-lg shadow-sm border">{renderList()}</div>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {pendingDecision && (
        <ConfirmDialog
          isOpen
          onClose={cancelDecision}
          onConfirm={confirmDecision}
          {...getDecisionDialog(pendingDecision)}
        />
      )}
    </div>
  );
};

export default LandlordApplications;

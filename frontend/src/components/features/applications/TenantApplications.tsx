import ConfirmDialog from '@/components/shared/ConfirmDialog';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import Pagination from '@/components/shared/Pagination';
import ListingTitle from '@/components/shared/Property/ListingTitle';
import Button from '@/components/ui/Button/Button';
import { useTenantApplications } from '@/hooks/applications/useTenantApplications';
import { ApplicationStatus } from '@/lib/applications/types';
import { formatPrice } from '@/utils/formatPrice';
import { formatShortDate } from '@/utils/formatDate';
import ApplicationStatusBadge from './ApplicationStatusBadge';

interface TenantApplicationsProps {
  isHiddenWhenEmpty?: boolean;
}

const TenantApplications = ({
  isHiddenWhenEmpty = false,
}: TenantApplicationsProps) => {
  const {
    applications,
    totalPages,
    page,
    setPage,
    isLoading,
    isError,
    refetch,
    applicationToWithdraw,
    askForWithdrawal,
    cancelWithdrawal,
    confirmWithdrawal,
    isWithdrawing,
  } = useTenantApplications();

  const isEmpty = !isError && applications.length === 0;

  if (isHiddenWhenEmpty && isEmpty && page === 1) {
    return null;
  }

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return (
        <ErrorState
          error="Failed to load your applications."
          onRetry={refetch}
        />
      );
    }

    if (applications.length === 0) {
      return (
        <p className="text-gray-600">
          You have not applied for any property yet.
        </p>
      );
    }

    return (
      <ul className="divide-y divide-gray-100">
        {applications.map((application) => {
          const { slug, status, createdAt, property } = application;

          return (
            <li
              key={slug}
              className="py-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <ListingTitle listing={property} className="font-medium">
                  {property.title ?? 'Untitled Property'}
                </ListingTitle>
                <p className="text-sm text-gray-500">
                  {property.city}, {formatPrice(property.price)}, sent{' '}
                  {formatShortDate(createdAt)}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 flex-shrink-0">
                <ApplicationStatusBadge status={status} />
                {status === ApplicationStatus.PENDING && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isWithdrawing}
                    onClick={() => askForWithdrawal(application)}
                  >
                    Withdraw
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 pb-4 md:px-6 md:pb-6">
      <section className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-semibold mb-4">My applications</h2>
        {renderList()}
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </section>

      {applicationToWithdraw && (
        <ConfirmDialog
          isOpen
          onClose={cancelWithdrawal}
          onConfirm={confirmWithdrawal}
          title="Withdraw application"
          message={`Withdraw your application for ${applicationToWithdraw.property.title ?? 'this property'}? The owner will no longer be able to accept it.`}
          confirmText="Withdraw"
        />
      )}
    </div>
  );
};

export default TenantApplications;

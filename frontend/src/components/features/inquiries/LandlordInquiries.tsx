import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import Pagination from '@/components/shared/Pagination';
import StatusTabs from '@/components/shared/StatusTabs';
import {
  InquiryTab,
  useLandlordInquiries,
} from '@/hooks/inquiries/useLandlordInquiries';
import { InquiryStatus } from '@/lib/inquiries/types';
import LandlordInquiryItem from './LandlordInquiryItem';

const TABS: { id: InquiryTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: InquiryStatus.NEW, label: 'New' },
  { id: InquiryStatus.ANSWERED, label: 'Answered' },
  { id: InquiryStatus.CLOSED, label: 'Closed' },
];

const LandlordInquiries = () => {
  const {
    inquiries,
    totalPages,
    page,
    setPage,
    activeTab,
    changeTab,
    isLoading,
    isError,
    refetch,
    changeStatus,
    pendingChange,
  } = useLandlordInquiries();

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return <ErrorState error="Failed to load messages." onRetry={refetch} />;
    }

    if (inquiries.length === 0) {
      return (
        <p className="p-8 text-center text-gray-600">No messages found.</p>
      );
    }

    return (
      <ul className="divide-y divide-gray-100">
        {inquiries.map((inquiry) => (
          <LandlordInquiryItem
            key={inquiry.id}
            inquiry={inquiry}
            status={
              pendingChange?.id === inquiry.id
                ? pendingChange.status
                : inquiry.status
            }
            isDisabled={!!pendingChange}
            onStatusChange={(status) =>
              changeStatus({ id: inquiry.id, status })
            }
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="p-4 md:p-0 space-y-4 md:space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Messages</h1>

      <StatusTabs tabs={TABS} activeTab={activeTab} onChange={changeTab} />

      <div className="bg-white rounded-lg shadow-sm border">{renderList()}</div>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
};

export default LandlordInquiries;

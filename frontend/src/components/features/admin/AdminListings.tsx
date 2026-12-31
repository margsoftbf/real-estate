import { useState } from 'react';
import EditableInput from '@/components/common/EditableInput';
import PropertyHistory from '@/components/features/property-history/PropertyHistory';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import Dialog from '@/components/shared/Dialog';
import EmptyState from '@/components/shared/EmptyState';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import Pagination from '@/components/shared/Pagination';
import StatusTabs from '@/components/shared/StatusTabs';
import Button from '@/components/ui/Button/Button';
import {
  AdminListingsTab,
  useAdminListings,
} from '@/hooks/admin/useAdminListings';
import {
  propertiesAdminApi,
  PropertyAdminDto,
} from '@/lib/properties/for-admin/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import AdminListingsTable, { AdminListingAction } from './AdminListingsTable';
import BlockListingDialog from './BlockListingDialog';

const TABS: { id: AdminListingsTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Hidden or blocked' },
];

interface OpenDialog {
  action: AdminListingAction;
  listing: PropertyAdminDto;
}

const AdminListings = () => {
  const {
    listings,
    totalPages,
    page,
    setPage,
    activeTab,
    changeTab,
    searchText,
    setSearchText,
    submitSearch,
    isLoading,
    isError,
    refetch,
    unblock,
    isUnblocking,
  } = useAdminListings();
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const closeDialog = () => setOpenDialog(null);

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return <ErrorState error="Failed to load listings." onRetry={refetch} />;
    }

    if (listings.length === 0) {
      return <EmptyState />;
    }

    return (
      <AdminListingsTable
        listings={listings}
        isDisabled={isUnblocking}
        onAction={(action, listing) => setOpenDialog({ action, listing })}
      />
    );
  };

  const renderDialog = ({ action, listing }: OpenDialog) => {
    const title = listing.title ?? 'Untitled Property';

    if (action === 'block') {
      return <BlockListingDialog listing={listing} onClose={closeDialog} />;
    }

    if (action === 'unblock') {
      return (
        <ConfirmDialog
          isOpen
          onClose={closeDialog}
          onConfirm={() => unblock(listing)}
          title="Unblock listing"
          message={`Unblock "${title}"? It will stay hidden until its owner publishes it again.`}
          confirmText="Unblock"
        />
      );
    }

    return (
      <Dialog title={`History of ${title}`} onClose={closeDialog}>
        <div className="p-6">
          <PropertyHistory
            queryKey={propertyQueryKeys.admin.history(listing.id)}
            loadHistory={() => propertiesAdminApi.findHistory(listing.id)}
          />
        </div>
      </Dialog>
    );
  };

  return (
    <div className="p-4 md:p-0 space-y-4 md:space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Listings</h1>

      <form
        role="search"
        onSubmit={submitSearch}
        className="flex items-end gap-3 max-w-lg"
      >
        <div className="flex-1 min-w-0">
          <EditableInput
            fieldName="search"
            label="Search"
            placeholder="Title, city or owner email"
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg">
          Search
        </Button>
      </form>

      <StatusTabs tabs={TABS} activeTab={activeTab} onChange={changeTab} />

      <div className="bg-white rounded-lg shadow-sm border">{renderList()}</div>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {openDialog && renderDialog(openDialog)}
    </div>
  );
};

export default AdminListings;

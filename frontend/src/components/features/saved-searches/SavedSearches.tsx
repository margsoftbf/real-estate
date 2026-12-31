import Link from 'next/link';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import Button from '@/components/ui/Button/Button';
import Switch from '@/components/ui/Switch/Switch';
import { useSavedSearches } from '@/hooks/saved-searches/useSavedSearches';
import { formatShortDate } from '@/utils/formatDate';

const PAGE_LABELS = { rent: 'For rent', buy: 'For sale' };

const SavedSearches = () => {
  const {
    searches,
    isLoading,
    isError,
    refetch,
    toggleAlerts,
    isTogglingAlerts,
    searchToDelete,
    askForDeletion,
    cancelDeletion,
    confirmDeletion,
    isDeleting,
  } = useSavedSearches();

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return (
        <ErrorState
          error="Failed to load your saved searches."
          onRetry={refetch}
        />
      );
    }

    if (searches.length === 0) {
      return (
        <p className="p-8 text-center text-gray-600">
          You have not saved any searches yet.
        </p>
      );
    }

    return (
      <ul className="divide-y divide-gray-100">
        {searches.map((search) => (
          <li
            key={search.id}
            className="p-4 md:px-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="min-w-0 flex-1 basis-60">
              <Link
                href={`/${search.page}?${search.queryString}`}
                className="font-medium text-primary-violet-dark hover:underline break-words"
              >
                {search.name}
              </Link>
              <p className="text-sm text-gray-500">
                {PAGE_LABELS[search.page]}, saved{' '}
                {formatShortDate(search.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span id={`alerts-${search.id}`} className="text-sm">
                Email new listings
              </span>
              <Switch
                checked={search.alertsEnabled}
                disabled={isTogglingAlerts}
                onCheckedChange={() => toggleAlerts(search)}
                aria-labelledby={`alerts-${search.id}`}
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Delete ${search.name}`}
              disabled={isDeleting}
              onClick={() => askForDeletion(search)}
              className="shrink-0"
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section
      aria-labelledby="saved-searches"
      className="p-4 md:p-0 md:mt-10 space-y-4"
    >
      <h2 id="saved-searches" className="text-2xl font-bold text-gray-900">
        Saved searches
      </h2>
      <div className="bg-white rounded-lg shadow-sm border">{renderList()}</div>

      {searchToDelete && (
        <ConfirmDialog
          isOpen
          onClose={cancelDeletion}
          onConfirm={confirmDeletion}
          title="Delete saved search"
          message={`Delete "${searchToDelete.name}" from your saved searches?`}
          confirmText="Delete"
        />
      )}
    </section>
  );
};

export default SavedSearches;

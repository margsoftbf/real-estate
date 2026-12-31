import Link from 'next/link';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import PropertyCard from '@/components/shared/Property/PropertyCard';
import { useSavedProperties } from '@/hooks/saved-properties/useSavedProperties';

const SavedProperties = () => {
  const {
    data: properties = [],
    isLoading,
    isError,
    refetch,
  } = useSavedProperties();

  const renderList = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (isError) {
      return (
        <ErrorState
          error="Failed to load your saved listings."
          onRetry={refetch}
        />
      );
    }

    if (properties.length === 0) {
      return (
        <div className="bg-white p-8 rounded-lg shadow-sm border text-center">
          <p className="text-gray-600 mb-4">
            You have not saved any listings yet.
          </p>
          <Link
            href="/rent"
            className="font-medium text-primary-violet-dark hover:underline"
          >
            Browse homes for rent
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {properties.map((property) => (
          <PropertyCard key={property.slug} property={property} />
        ))}
      </div>
    );
  };

  return (
    <div className="p-4 md:p-0 space-y-4 md:space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Saved listings</h1>
      {renderList()}
    </div>
  );
};

export default SavedProperties;

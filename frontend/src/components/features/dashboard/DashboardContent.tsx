import React from 'react';
import { useMyListings } from '@/hooks/landlord/useMyListings';
import { useListingStats } from '@/hooks/landlord/useListingStats';
import ErrorState from '@/components/shared/ErrorState';
import LoadingState from '@/components/shared/LoadingState';
import { formatPrice } from '@/utils/formatPrice';
import { StatCard } from './StatCard';
import { QuickActions } from './QuickActions';
import { RecentProperties } from './RecentProperties';
import { PropertyPerformance } from './PropertyPerformance';
import { QuickTips } from './QuickTips';

export const DashboardContent = () => {
  const listings = useMyListings();
  const {
    stats: {
      totalCount,
      rentCount,
      saleCount,
      activeCount,
      activeRentCount,
      averagePrice,
      averageRent,
    },
    ...statsQuery
  } = useListingStats();

  if (listings.isLoading || statsQuery.isLoading) {
    return <LoadingState />;
  }

  if (listings.error || statsQuery.isError) {
    return (
      <ErrorState
        error={listings.error ?? 'Failed to load statistics. Please try again.'}
        onRetry={() => {
          listings.refetch();
          statsQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Properties"
          value={totalCount}
          subtitle={`${activeCount} active`}
          className="text-gray-900"
        />
        <StatCard
          title="Average Rent Price"
          value={averageRent === null ? 'N/A' : formatPrice(averageRent)}
          subtitle={`From ${activeRentCount} active rentals`}
          className="text-green-600"
        />
        <StatCard
          title="For Rent"
          value={rentCount}
          subtitle={`${saleCount} for sale`}
          className="text-purple-600"
        />
        <StatCard
          title="Active Properties"
          value={`${Math.round((activeCount / (totalCount || 1)) * 100)}%`}
          subtitle={`${activeCount} of ${totalCount} properties`}
          className="text-orange-600"
        />
      </div>

      <QuickActions />

      <RecentProperties properties={listings.properties} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PropertyPerformance
          averagePrice={averagePrice}
          activeCount={activeCount}
          totalCount={totalCount}
        />
        <QuickTips />
      </div>
    </div>
  );
};

export default DashboardContent;

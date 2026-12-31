import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useUser } from '@/hooks/auth/useUser';
import { propertiesLandlordApi } from '@/lib/properties/for-landlord/api';
import {
  fromModalFilters,
  PropertyModalFilters,
  toModalFilters,
} from '@/lib/properties/filters';
import { PropertyQuery } from '@/lib/properties/query';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { PropertyType } from '@/types/properties/public-types';
import { useDeleteDialog } from './useDeleteDialog';
import { useDeleteListing } from './useDeleteListing';
import { useListingStats } from './useListingStats';

type ListingTab = PropertyType | 'all';

const PAGE_SIZE = 10;
const LISTINGS_STALE_TIME_MS = 5 * 60 * 1000;

export const useMyListings = () => {
  const { data: userInfo, isLoading: userLoading } = useUser();
  const isLandlord = !userLoading && userInfo?.role === 'landlord';

  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ListingTab>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(() => toModalFilters({}));

  const { deleteDialog, openDeleteDialog, closeDeleteDialog } =
    useDeleteDialog();
  const deleteListing = useDeleteListing(closeDeleteDialog);
  const { stats } = useListingStats(isLandlord);

  const activeFilters = fromModalFilters(filters);
  const isFiltered =
    !!searchQuery ||
    activeTab !== 'all' ||
    Object.keys(activeFilters).length > 0;

  const query: PropertyQuery = {
    page: currentPage,
    limit: PAGE_SIZE,
    search: searchQuery || undefined,
    filters: {
      ...activeFilters,
      type: activeTab === 'all' ? undefined : activeTab,
    },
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: propertyQueryKeys.landlord.list({ ...query }),
    queryFn: () => propertiesLandlordApi.findAll(query),
    enabled: isLandlord,
    staleTime: LISTINGS_STALE_TIME_MS,
  });

  const totalPages = Math.ceil(
    (data?.meta?.totalItems ?? 0) / (data?.meta?.itemsPerPage || PAGE_SIZE)
  );

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const handleSearchQueryChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    setCurrentPage(1);
  };

  const handleTabChange = (tab: ListingTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const applyFilters = (appliedFilters: PropertyModalFilters) => {
    setFilters(appliedFilters);
    setCurrentPage(1);
  };

  const confirmDelete = () => {
    if (deleteDialog.propertySlug) {
      deleteListing.mutate(deleteDialog.propertySlug);
    }
  };

  return {
    totalCount: stats.totalCount,
    rentCount: stats.rentCount,
    saleCount: stats.saleCount,
    properties: data?.data ?? [],
    isLoading,
    error: error ? 'Failed to load properties. Please try again.' : null,
    totalPages,
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery: handleSearchQueryChange,
    handleSearch,
    activeTab,
    setActiveTab: handleTabChange,
    showFilters,
    setShowFilters,
    filters,
    applyFilters,
    isFiltered,
    deleteDialog,
    openDeleteDialog,
    closeDeleteDialog,
    confirmDelete,
    refetch,
  };
};

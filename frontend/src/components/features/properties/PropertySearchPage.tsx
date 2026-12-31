import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import PublicLayout from '@/components/layout/PublicLayout';
import SaveSearchButton from '@/components/features/saved-searches/SaveSearchButton';
import PropertyCard from '@/components/shared/Property/PropertyCard';
import PropertySearchSection from '@/components/shared/Property/PropertySearchSection';
import Breadcrumbs from '@/components/shared/Breadcrumbs';
import FilterModal from '@/components/shared/FilterModal';
import Pagination from '@/components/shared/Pagination';
import ActiveFiltersSection from '@/components/shared/ActiveFiltersSection';
import LoadingState from '@/components/shared/LoadingState';
import ErrorState from '@/components/shared/ErrorState';
import EmptyState from '@/components/shared/EmptyState';
import { usePropertySearchWithURL } from '@/hooks/properties/usePropertySearchWithURL';
import {
  fromModalFilters,
  PropertyModalFilters,
  removeEmptyFilters,
  suggestSearchName,
  toModalFilters,
} from '@/lib/properties/filters';

interface PropertySearchPageProps {
  search: ReturnType<typeof usePropertySearchWithURL>;
  breadcrumb: string;
  heading: string;
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
}

const PropertySearchPage = ({
  search,
  breadcrumb,
  heading,
  seo,
}: PropertySearchPageProps) => {
  const {
    properties,
    isPending,
    error,
    totalPages,
    currentPage,
    currentSearch,
    currentFilters,
    searchType,
    queryStringWithoutPage,
    setSearch,
    setFilters,
    setPage,
    clearFilters,
  } = search;

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  const handleApplyFilters = (modalFilters: PropertyModalFilters) => {
    setFilters(
      removeEmptyFilters({
        ...fromModalFilters(modalFilters),
        isPopular: currentFilters.isPopular,
      })
    );
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handlePageChange = (page: number) => {
    setPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderResults = () => {
    if (isPending) {
      return <LoadingState />;
    }

    if (error) {
      return (
        <ErrorState
          error={error.message || 'Failed to load properties'}
          onRetry={() => window.location.reload()}
        />
      );
    }

    if (properties.length === 0) {
      return <EmptyState />;
    }

    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {properties.map((property) => (
            <PropertyCard key={property.slug} property={property} />
          ))}
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </>
    );
  };

  return (
    <PublicLayout>
      <Head>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords} />
      </Head>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative overflow-hidden">
        <div className="mb-6">
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: breadcrumb }]}
          />
        </div>
        <div className="mb-4">
          <h1 className="text-h3 text-primary-black text-center lg:text-h2 lg:text-left mb-6">
            {heading}
          </h1>
        </div>

        <PropertySearchSection
          searchTerm={searchInput}
          onSearchTermChange={setSearchInput}
          onSubmit={handleSearch}
          onFiltersClick={() => setIsFilterModalOpen(true)}
        />

        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <ActiveFiltersSection
            appliedSearchTerm={currentSearch}
            filters={currentFilters as Record<string, string | boolean | null>}
            onSearchTermClear={() => setSearch('')}
            onFilterChange={(key, value) =>
              setFilters(
                removeEmptyFilters({ ...currentFilters, [key]: value })
              )
            }
            onClearAll={clearFilters}
          />
          <SaveSearchButton
            search={{
              name: suggestSearchName(currentSearch, currentFilters),
              page: searchType,
              queryString: queryStringWithoutPage,
            }}
          />
        </div>

        {renderResults()}
      </div>

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={toModalFilters(currentFilters)}
        onApplyFilters={handleApplyFilters}
      />
    </PublicLayout>
  );
};

export default PropertySearchPage;

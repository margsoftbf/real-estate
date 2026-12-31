import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import {
  usePropertySearch,
  UsePropertiesQueryOptions,
} from './usePropertiesQuery';
import { PropertyFilters, PropertySearchType } from '@/lib/properties/query';
import { rememberSearch } from '@/lib/properties/last-search';
import { fromUrlParams, removeEmptyFilters } from '@/lib/properties/filters';

const URL_SYNC_DEBOUNCE_MS = 100;

const buildQueryString = ({
  page,
  search,
  filters,
}: UsePropertiesQueryOptions): string => {
  const params = new URLSearchParams();

  if (page && page > 1) {
    params.set('page', String(page));
  }

  if (search) {
    params.set('search', search);
  }

  Object.entries(removeEmptyFilters(filters ?? {})).forEach(([key, value]) =>
    params.set(key, String(value))
  );

  return params.toString();
};

interface UsePropertySearchWithURLOptions {
  type: PropertySearchType;
  routePath: string;
  defaultLimit?: number;
}

export const usePropertySearchWithURL = ({
  type,
  routePath,
  defaultLimit = 12,
}: UsePropertySearchWithURLOptions) => {
  const router = useRouter();
  const [queryOptions, setQueryOptions] = useState<UsePropertiesQueryOptions>({
    page: 1,
    limit: defaultLimit,
    enabled: false,
  });

  const query = usePropertySearch(type, queryOptions);

  useEffect(() => {
    if (!router.isReady) return;

    const timeout = setTimeout(() => {
      const { page, search, ...filterParams } = router.query;

      const filters = fromUrlParams(filterParams);

      const newQueryOptions = {
        page: page && typeof page === 'string' ? Number(page) : 1,
        limit: defaultLimit,
        search: search && typeof search === 'string' ? search : undefined,
        filters: Object.keys(filters).length > 0 ? filters : undefined,
        enabled: true,
      };

      setQueryOptions(newQueryOptions);
    }, URL_SYNC_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [router.isReady, router.asPath, router.query, defaultLimit]);

  useEffect(() => {
    if (router.isReady && router.pathname === `/${routePath}`) {
      rememberSearch(type, router.asPath);
    }
  }, [router.isReady, router.pathname, router.asPath, routePath, type]);

  const updateSearch = (changes: Partial<UsePropertiesQueryOptions>) => {
    const options = { ...queryOptions, ...changes };
    const queryString = buildQueryString(options);
    setQueryOptions(options);
    router.push(
      queryString ? `/${routePath}?${queryString}` : `/${routePath}`,
      undefined,
      { shallow: true }
    );
  };

  const setSearch = (search: string) =>
    updateSearch({ search: search || undefined, page: 1 });

  const setFilters = (filters: PropertyFilters) =>
    updateSearch({ filters, page: 1 });

  const setPage = (page: number) => updateSearch({ page });

  const clearFilters = () =>
    updateSearch({ page: 1, search: undefined, filters: undefined });

  return {
    ...query,
    searchType: type,
    queryStringWithoutPage: buildQueryString({
      ...queryOptions,
      page: undefined,
    }),
    currentSearch: queryOptions.search || '',
    currentFilters: queryOptions.filters || {},
    currentPage: queryOptions.page || 1,
    setSearch,
    setFilters,
    setPage,
    clearFilters,
    refetch: query.refetch,
  };
};

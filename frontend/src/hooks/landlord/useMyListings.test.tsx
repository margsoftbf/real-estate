import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUser } from '@/hooks/auth/useUser';
import {
  propertiesLandlordApi,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import { toModalFilters } from '@/lib/properties/filters';
import { PropertyQuery } from '@/lib/properties/query';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { UserRole } from '@/types/types';
import { PropertyType } from '@/types/properties/public-types';
import { useMyListings } from './useMyListings';

vi.mock('@/hooks/auth/useUser', () => ({ useUser: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ showError }),
}));
vi.mock('@/lib/properties/for-landlord/api', () => ({
  propertiesLandlordApi: {
    findAll: vi.fn(),
    getStats: vi.fn(async () => ({ totalCount: 0 })),
    remove: vi.fn(),
  },
}));

const { showError } = vi.hoisted(() => ({ showError: vi.fn() }));

let listings: PropertyLandlordDto[];

const createListing = (slug: string): PropertyLandlordDto => ({
  slug,
  type: PropertyType.RENT,
  price: 1000,
  city: 'Krakow',
  country: 'Poland',
  title: slug,
  photos: [],
  description: null,
  latitude: 50.06,
  longitude: 19.94,
  features: null,
  priceHistory: [],
  isPopular: false,
  isActive: true,
  availabilityStatus: 'available',
  blockReason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const createUserQuery = (role: UserRole) =>
  ({ data: { role }, isLoading: false }) as ReturnType<typeof useUser>;

const findPage = async ({ page = 1, limit = 10 }: PropertyQuery = {}) => ({
  data: listings.slice((page - 1) * limit, page * limit),
  meta: { totalItems: listings.length, itemsPerPage: limit },
});

const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const renderListings = (client = createClient()) => {
  return renderHook(() => useMyListings(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
};

const deleteListing = (
  hook: ReturnType<typeof renderListings>,
  slug: string
) => {
  act(() => hook.result.current.openDeleteDialog(slug, slug));
  act(() => hook.result.current.confirmDelete());
};

describe('useMyListings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listings = Array.from({ length: 11 }, (_, index) =>
      createListing(`listing-${index}`)
    );
    vi.mocked(useUser).mockReturnValue(createUserQuery(UserRole.LANDLORD));
    vi.mocked(propertiesLandlordApi.findAll, {
      partial: true,
      deep: true,
    }).mockImplementation(findPage);
  });

  it('goes back to the first page and queries with the applied filters', async () => {
    const hook = renderListings();
    await waitFor(() => expect(hook.result.current.totalPages).toBe(2));

    act(() => hook.result.current.setCurrentPage(2));
    act(() => hook.result.current.setActiveTab(PropertyType.RENT));
    act(() =>
      hook.result.current.applyFilters(toModalFilters({ minPrice: 500 }))
    );

    await waitFor(() =>
      expect(propertiesLandlordApi.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: undefined,
        filters: { minPrice: 500, type: PropertyType.RENT },
      })
    );
  });

  it('knows whether the list is narrowed down', () => {
    const { result } = renderListings();
    expect(result.current.isFiltered).toBe(false);

    act(() => result.current.setSearchQuery('Krakow'));
    expect(result.current.isFiltered).toBe(true);

    act(() => result.current.setSearchQuery(''));
    act(() => result.current.setActiveTab(PropertyType.SELL));
    expect(result.current.isFiltered).toBe(true);

    act(() => result.current.setActiveTab('all'));
    act(() => result.current.applyFilters(toModalFilters({ minPrice: 500 })));
    expect(result.current.isFiltered).toBe(true);
  });

  it('goes back to the first page when the search changes', async () => {
    const hook = renderListings();
    await waitFor(() => expect(hook.result.current.totalPages).toBe(2));

    act(() => hook.result.current.setCurrentPage(2));
    act(() => hook.result.current.setSearchQuery('Krakow'));

    expect(hook.result.current.currentPage).toBe(1);
  });

  it('shows the previous page after the last listing of a page is deleted', async () => {
    vi.mocked(propertiesLandlordApi.remove).mockImplementation(async (slug) => {
      listings = listings.filter((listing) => listing.slug !== slug);
    });
    const hook = renderListings();
    await waitFor(() => expect(hook.result.current.totalPages).toBe(2));
    act(() => hook.result.current.setCurrentPage(2));
    await waitFor(() => expect(hook.result.current.properties).toHaveLength(1));

    deleteListing(hook, 'listing-10');

    await waitFor(() => expect(hook.result.current.currentPage).toBe(1));
    await waitFor(() =>
      expect(hook.result.current.properties).toHaveLength(10)
    );
    expect(hook.result.current.deleteDialog.isOpen).toBe(false);
  });

  it('refreshes the public lists after a listing is deleted', async () => {
    vi.mocked(propertiesLandlordApi.remove).mockResolvedValue(undefined);
    const publicList = propertyQueryKeys.byType('rent', { page: 1 });
    const client = createClient();
    client.setQueryData(publicList, []);
    const hook = renderListings(client);
    await waitFor(() =>
      expect(hook.result.current.properties).toHaveLength(10)
    );

    deleteListing(hook, 'listing-0');

    await waitFor(() =>
      expect(client.getQueryState(publicList)?.isInvalidated).toBe(true)
    );
  });

  it('brings the listing back and reports it when deleting fails', async () => {
    vi.mocked(propertiesLandlordApi.remove).mockRejectedValue(
      new Error('Server error')
    );
    const hook = renderListings();
    await waitFor(() =>
      expect(hook.result.current.properties).toHaveLength(10)
    );
    vi.mocked(propertiesLandlordApi.findAll).mockReturnValue(
      new Promise(() => {})
    );

    deleteListing(hook, 'listing-0');

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(hook.result.current.properties[0]?.slug).toBe('listing-0')
    );
  });

  it('does not load listings for other roles', () => {
    vi.mocked(useUser).mockReturnValue(createUserQuery(UserRole.TENANT));

    renderListings();

    expect(propertiesLandlordApi.findAll).not.toHaveBeenCalled();
  });
});

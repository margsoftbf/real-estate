import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useRouter } from 'next/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { useRent } from '@/hooks/properties/useRent';
import { propertiesApi } from '@/lib/properties/api';
import { createProperty } from '@/test/factories';
import { PropertyPublicDto } from '@/types/properties/public-types';
import PropertySearchPage from './PropertySearchPage';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'unauthenticated' }),
}));
vi.mock('@/lib/properties/api', () => ({
  propertiesApi: { findByType: vi.fn() },
}));
vi.mock('@/lib/cities/search', () => ({ searchCities: vi.fn(async () => []) }));
vi.mock('@/components/layout/PublicLayout', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

const push = vi.fn();

const mockProperties = (properties: PropertyPublicDto[], totalPages = 1) =>
  vi.mocked(propertiesApi.findByType).mockResolvedValue({
    data: properties,
    meta: { itemsPerPage: 12, totalPages },
    links: { current: '' },
  });

const RentSearch = () => (
  <PropertySearchPage
    search={useRent()}
    breadcrumb="Rent"
    heading="Homes to rent"
    seo={{ title: '', description: '', keywords: '' }}
  />
);

const renderAt = (asPath: string, isReady = true) => {
  const { searchParams } = new URL(asPath, 'http://localhost');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  vi.mocked(useRouter, { partial: true }).mockReturnValue({
    push,
    asPath,
    isReady,
    query: Object.fromEntries(searchParams),
  });

  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RentSearch />
      </ToastProvider>
    </QueryClientProvider>
  );
};

const removeFilter = async (label: string) => {
  const chip = (await screen.findByText(label)).parentElement as HTMLElement;
  fireEvent.click(within(chip).getByRole('button'));
};

const expectLastUrl = (url: string) =>
  expect(push).toHaveBeenLastCalledWith(url, undefined, { shallow: true });

describe('PropertySearchPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    mockProperties([createProperty()]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('loads the listings described by the URL', async () => {
    renderAt('/rent?page=2&search=Krakow&minPrice=500&garage=false&utm=mail');

    expect(await screen.findByText('Sunny flat')).toBeInTheDocument();
    expect(propertiesApi.findByType).toHaveBeenCalledExactlyOnceWith('rent', {
      page: 2,
      limit: 12,
      search: 'Krakow',
      filters: { minPrice: 500, garage: false },
    });
  });

  it('waits for the URL before loading', async () => {
    vi.useFakeTimers();
    renderAt('/rent', false);

    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(propertiesApi.findByType).not.toHaveBeenCalled();
  });

  it('removes one filter from the URL and returns to the first page', async () => {
    renderAt('/rent?page=2&search=Krakow&minPrice=500&garage=true');

    await removeFilter('Min Price: 500');

    expectLastUrl('/rent?search=Krakow&garage=true');
  });

  it('removes the search from the URL and keeps the filters', async () => {
    renderAt('/rent?search=Krakow&garage=true');

    await removeFilter('"Krakow"');

    expectLastUrl('/rent?garage=true');
  });

  it('keeps the filters when the page changes', async () => {
    mockProperties([createProperty()], 3);
    renderAt('/rent?garage=true');

    fireEvent.click(await screen.findByRole('button', { name: 'Next page' }));

    expectLastUrl('/rent?page=2&garage=true');
  });

  it('adds the submitted search to the URL and returns to the first page', async () => {
    renderAt('/rent?page=2&garage=true');
    await screen.findByText('Sunny flat');

    const [input] = screen.getAllByPlaceholderText('Search location');
    fireEvent.change(input, { target: { value: 'Gdansk' } });
    fireEvent.blur(input);
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expectLastUrl('/rent?search=Gdansk&garage=true');
  });

  it('starts the filter form from the URL and writes the changes back', async () => {
    renderAt(
      '/rent?page=2&search=Krakow&minPrice=500&garage=true&isPopular=true'
    );
    await screen.findByText('Sunny flat');

    fireEvent.click(screen.getAllByRole('button', { name: 'Filters' })[0]);
    const minPrice = screen.getByPlaceholderText('Min Price');
    expect(minPrice).toHaveDisplayValue('500');
    fireEvent.change(minPrice, { target: { value: '700' } });
    fireEvent.click(screen.getByText('Apply Filters'));

    expectLastUrl(
      '/rent?search=Krakow&minPrice=700&garage=true&isPopular=true'
    );
  });

  it('clears the search and all filters', async () => {
    renderAt('/rent?page=2&search=Krakow&garage=true');

    fireEvent.click(await screen.findByText('Clear all'));

    expectLastUrl('/rent');
    expect(push).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Active filters:')).not.toBeInTheDocument();
  });

  it('tells the user when nothing matches', async () => {
    mockProperties([]);
    renderAt('/rent?city=Atlantis');

    expect(await screen.findByText(/No properties found/)).toBeInTheDocument();
  });

  it('shows the reason when loading fails', async () => {
    vi.mocked(propertiesApi.findByType).mockRejectedValue(
      new Error('Server is down')
    );
    renderAt('/rent');

    expect(await screen.findByText('Server is down')).toBeInTheDocument();
    expect(screen.queryByText(/No properties found/)).not.toBeInTheDocument();
  });
});

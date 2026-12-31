import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { useUser } from '@/hooks/auth/useUser';
import {
  propertiesLandlordApi,
  PropertyLandlordDto,
  PropertyLandlordStats,
} from '@/lib/properties/for-landlord/api';
import { createListing } from '@/test/factories';
import { UserRole } from '@/types/types';
import DashboardContent from './DashboardContent';

vi.mock('@/hooks/auth/useUser', () => ({ useUser: vi.fn() }));
vi.mock('@/lib/properties/for-landlord/api', () => ({
  propertiesLandlordApi: { findAll: vi.fn(), getStats: vi.fn() },
}));

const createStats = (
  overrides: Partial<PropertyLandlordStats> = {}
): PropertyLandlordStats => ({
  totalCount: 0,
  rentCount: 0,
  saleCount: 0,
  activeCount: 0,
  activeRentCount: 0,
  averagePrice: null,
  averageRent: null,
  ...overrides,
});

const mockListings = (listings: PropertyLandlordDto[]) =>
  vi.mocked(propertiesLandlordApi.findAll).mockResolvedValue({
    data: listings,
    meta: { totalItems: listings.length, itemsPerPage: 10 },
    links: { current: '' },
  });

const renderDashboard = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <DashboardContent />
      </ToastProvider>
    </QueryClientProvider>
  );
};

const findStat = async (title: string) =>
  (await screen.findByText(title)).parentElement;

describe('DashboardContent', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useUser).mockReturnValue({
      data: { role: UserRole.LANDLORD },
      isLoading: false,
    } as ReturnType<typeof useUser>);
    vi.mocked(propertiesLandlordApi.getStats).mockResolvedValue(createStats());
    mockListings([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the statistics of the landlord', async () => {
    mockListings([createListing()]);
    vi.mocked(propertiesLandlordApi.getStats).mockResolvedValue(
      createStats({
        totalCount: 3,
        activeCount: 2,
        activeRentCount: 1,
        averagePrice: 180000,
        averageRent: 2500,
      })
    );
    renderDashboard();

    expect(await findStat('Average Rent Price')).toHaveTextContent('$2,500');
    expect(await findStat('Average Price')).toHaveTextContent('$180,000');
    expect(await findStat('Active Properties')).toHaveTextContent('67%');
    expect(screen.getByText('Sunny flat')).toBeInTheDocument();
  });

  it('shows N/A and 0% when there are no listings', async () => {
    renderDashboard();

    expect(await findStat('Average Rent Price')).toHaveTextContent('N/A');
    expect(await findStat('Average Price')).toHaveTextContent('N/A');
    expect(await findStat('Active Properties')).toHaveTextContent('0%');
    expect(screen.getByText('No properties yet')).toBeInTheDocument();
  });

  it('shows an error instead of zeros and recovers after a retry', async () => {
    vi.mocked(propertiesLandlordApi.getStats)
      .mockRejectedValueOnce(new Error('Server error'))
      .mockResolvedValueOnce(createStats({ totalCount: 7 }));
    renderDashboard();

    expect(
      await screen.findByText('Failed to load statistics. Please try again.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Total Properties')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('0 of 7 properties')).toBeInTheDocument();
  });

  it('retries the listings when only they failed', async () => {
    vi.mocked(propertiesLandlordApi.findAll).mockRejectedValueOnce(
      new Error('Server error')
    );
    renderDashboard();

    expect(
      await screen.findByText('Failed to load properties. Please try again.')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('No properties yet')).toBeInTheDocument();
  });

  it('does not show zeros while the statistics load', async () => {
    vi.useFakeTimers();
    vi.mocked(propertiesLandlordApi.getStats).mockReturnValue(
      new Promise(() => undefined)
    );
    renderDashboard();

    await act(() => vi.advanceTimersByTimeAsync(100));

    expect(propertiesLandlordApi.getStats).toHaveBeenCalled();
    expect(screen.queryByText('0 of 0 properties')).not.toBeInTheDocument();
  });
});

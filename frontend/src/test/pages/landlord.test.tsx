import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { useUser } from '@/hooks/auth/useUser';
import AddListingPage from '@/pages/landlord/add-listing';
import ApplicationsPage from '@/pages/landlord/applications';
import EditListingPage from '@/pages/landlord/edit-listing/[slug]';
import InquiriesPage from '@/pages/landlord/inquiries';
import MyListingsPage from '@/pages/landlord/my-listings';

vi.mock('@/hooks/auth/useUser', () => ({ useUser: vi.fn() }));
vi.mock('@/components/shared/LocationMap', () => ({ default: () => null }));

describe('landlord pages', () => {
  it.each([
    ['add listing', AddListingPage],
    ['applications', ApplicationsPage],
    ['edit listing', EditListingPage],
    ['messages', InquiriesPage],
    ['my listings', MyListingsPage],
  ])('lets the user retry on "%s" when the account fails', (_, Page) => {
    const refetch = vi.fn();
    vi.mocked(useUser, { partial: true }).mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Server error'),
      refetch,
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <Page />
        </ToastProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText('Failed to load your account.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});

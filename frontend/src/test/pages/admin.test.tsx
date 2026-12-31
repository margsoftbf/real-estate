import { fireEvent, screen } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUser } from '@/hooks/auth/useUser';
import { propertiesAdminApi } from '@/lib/properties/for-admin/api';
import AdminListingsPage from '@/pages/admin/listings';
import DashboardPage from '@/pages/dashboard';
import { createUser } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import { UserRole } from '@/types/types';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('@/hooks/auth/useUser', () => ({
  useUser: vi.fn(),
  useLogout: vi.fn(),
}));
vi.mock('@/lib/properties/for-admin/api', () => ({
  propertiesAdminApi: { findAll: vi.fn(() => new Promise(() => {})) },
}));

const replace = vi.fn();

const signInAs = (role: UserRole) =>
  vi.mocked(useUser, { partial: true }).mockReturnValue({
    data: createUser(role),
    isLoading: false,
  });

describe('admin pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter, { partial: true }).mockReturnValue({
      pathname: '/admin/listings',
      replace,
    });
  });

  it('shows the listings and their menu item to an admin', () => {
    signInAs(UserRole.ADMIN);
    renderWithProviders(<AdminListingsPage />);

    expect(
      screen.getByRole('heading', { name: 'Listings' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Listings' })).toHaveAttribute(
      'href',
      '/admin/listings'
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([UserRole.LANDLORD, UserRole.TENANT])(
    'sends the %s role away without loading the listings',
    (role) => {
      signInAs(role);
      renderWithProviders(<AdminListingsPage />);

      expect(replace).toHaveBeenCalledExactlyOnceWith('/dashboard');
      expect(propertiesAdminApi.findAll).not.toHaveBeenCalled();
    }
  );

  it('lets the user retry when the account fails', () => {
    const refetch = vi.fn();
    vi.mocked(useUser, { partial: true }).mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Server error'),
      refetch,
    });
    renderWithProviders(<AdminListingsPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(refetch).toHaveBeenCalledOnce();
  });

  it('opens the listings instead of the dashboard after login', () => {
    signInAs(UserRole.ADMIN);
    renderWithProviders(<DashboardPage />);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/admin/listings');
  });
});

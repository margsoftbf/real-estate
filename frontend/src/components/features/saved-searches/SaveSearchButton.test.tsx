import { ReactNode } from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/router';
import { SessionContextValue, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PropertySearchPage from '@/components/features/properties/PropertySearchPage';
import { useBuy } from '@/hooks/properties';
import { savedSearchesApi } from '@/lib/saved-searches/api';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next-auth/react', () => ({ useSession: vi.fn() }));
vi.mock('@/lib/saved-searches/api', () => ({
  savedSearchesApi: { create: vi.fn() },
}));
vi.mock('@/lib/properties/api', () => ({
  propertiesApi: { findByType: vi.fn(() => new Promise(() => {})) },
}));
vi.mock('@/components/layout/PublicLayout', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

const ALLOWED_BY_API = /^[\w%=&.*+-]+$/;

const push = vi.fn();

const setSession = (status: SessionContextValue['status']) =>
  vi.mocked(useSession, { partial: true }).mockReturnValue({ status });

const BuySearch = () => (
  <PropertySearchPage
    search={useBuy()}
    breadcrumb="Buy"
    heading="Homes to buy"
    seo={{ title: '', description: '', keywords: '' }}
  />
);

const renderAt = (asPath: string) => {
  const { searchParams } = new URL(asPath, 'http://localhost');
  vi.mocked(useRouter, { partial: true }).mockReturnValue({
    push,
    asPath,
    isReady: true,
    query: Object.fromEntries(searchParams),
  });
  renderWithProviders(<BuySearch />);
};

const getSaveButton = () => screen.getByRole('button', { name: 'Save search' });

const openDialog = async () => {
  await waitFor(() => expect(getSaveButton()).toBeEnabled());
  getSaveButton().focus();
  fireEvent.click(getSaveButton());

  return screen.findByRole('dialog', { name: 'Save search' });
};

const save = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('SaveSearchButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setSession('authenticated');
    vi.mocked(savedSearchesApi.create).mockResolvedValue();
  });

  it('saves the filters without the page number', async () => {
    renderAt('/buy?page=3&search=Krakow&minPrice=500&garage=true&utm=mail');
    const dialog = await openDialog();
    const name = screen.getByLabelText('Name');
    await waitFor(() => expect(name).toHaveFocus());
    expect(name).toHaveValue('Krakow, Min Price: 500, Garage: Yes');
    fireEvent.change(name, { target: { value: ' Family home ' } });
    save();

    expect(await screen.findByText('Search saved')).toBeInTheDocument();
    expect(savedSearchesApi.create).toHaveBeenCalledExactlyOnceWith({
      name: 'Family home',
      page: 'buy',
      queryString: 'search=Krakow&minPrice=500&garage=true',
    });
    expect(dialog).not.toBeInTheDocument();
    await waitFor(() => expect(getSaveButton()).toHaveFocus());
  });

  it('encodes the characters that the API does not accept', async () => {
    const city = "Łódź (Stare) L'Aquila~!/?";
    renderAt(`/buy?${new URLSearchParams({ search: city })}`);
    await openDialog();
    save();

    await waitFor(() => expect(savedSearchesApi.create).toHaveBeenCalled());
    const [{ queryString }] = vi.mocked(savedSearchesApi.create).mock.calls[0];
    expect(queryString).toMatch(ALLOWED_BY_API);
    expect(new URLSearchParams(queryString).get('search')).toBe(city);
  });

  it.each(['/buy', '/buy?page=2', '/buy?utm=mail'])(
    'is disabled without filters at %s',
    async (path) => {
      renderAt(path);
      await act(() => new Promise((resolve) => setTimeout(resolve, 150)));

      expect(getSaveButton()).toBeDisabled();
    }
  );

  it('sends a signed-out visitor to the login page and back', async () => {
    setSession('unauthenticated');
    renderAt('/buy?search=Krakow');
    await waitFor(() => expect(getSaveButton()).toBeEnabled());
    fireEvent.click(getSaveButton());

    expect(push).toHaveBeenCalledExactlyOnceWith({
      pathname: '/login',
      query: { returnTo: '/buy?search=Krakow' },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('requires a name', async () => {
    renderAt('/buy?search=Krakow');
    await openDialog();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: ' ' } });
    save();

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(savedSearchesApi.create).not.toHaveBeenCalled();
  });

  it('keeps the dialog open when the limit is reached', async () => {
    vi.mocked(savedSearchesApi.create).mockRejectedValue({
      code: 91001,
      message: 'You can save up to 20 searches',
    });
    renderAt('/buy?search=Krakow');
    const dialog = await openDialog();
    save();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You can save up to 20 searches'
    );
    expect(dialog).toBeInTheDocument();
  });
});

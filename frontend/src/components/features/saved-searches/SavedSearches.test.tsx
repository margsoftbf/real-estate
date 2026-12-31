import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savedSearchesApi } from '@/lib/saved-searches/api';
import { createSavedSearch } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import SavedSearches from './SavedSearches';

vi.mock('@/lib/saved-searches/api', () => ({
  savedSearchesApi: { findAll: vi.fn(), remove: vi.fn(), setAlerts: vi.fn() },
}));

const openDialog = async () => {
  fireEvent.click(
    await screen.findByRole('button', { name: 'Delete Flats in Krakow' })
  );

  return within(screen.getByRole('dialog', { name: 'Delete saved search' }));
};

describe('SavedSearches', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(savedSearchesApi.findAll).mockResolvedValue([
      createSavedSearch(),
      createSavedSearch({
        id: 'search-2',
        name: 'Houses',
        page: 'buy',
        queryString: 'homeType=house',
      }),
    ]);
    vi.mocked(savedSearchesApi.remove).mockResolvedValue();
  });

  it('opens each search on its own page', async () => {
    renderWithProviders(<SavedSearches />);

    expect(
      await screen.findByRole('link', { name: 'Flats in Krakow' })
    ).toHaveAttribute('href', '/rent?search=Krakow&minPrice=500');
    expect(screen.getByRole('link', { name: 'Houses' })).toHaveAttribute(
      'href',
      '/buy?homeType=house'
    );
  });

  it('deletes a search after confirmation', async () => {
    renderWithProviders(<SavedSearches />);
    const dialog = await openDialog();
    expect(savedSearchesApi.remove).not.toHaveBeenCalled();
    vi.mocked(savedSearchesApi.findAll).mockResolvedValue([]);
    fireEvent.click(dialog.getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByText('You have not saved any searches yet.')
    ).toBeInTheDocument();
    expect(savedSearchesApi.remove).toHaveBeenCalledExactlyOnceWith('search-1');
  });

  it('turns on emails for one search', async () => {
    renderWithProviders(<SavedSearches />);
    const [first] = await screen.findAllByLabelText('Email new listings');
    vi.mocked(savedSearchesApi.findAll).mockResolvedValue([
      createSavedSearch({ alertsEnabled: true }),
    ]);
    fireEvent.click(first);

    await waitFor(() =>
      expect(screen.getByLabelText('Email new listings')).toBeChecked()
    );
    expect(savedSearchesApi.setAlerts).toHaveBeenCalledExactlyOnceWith(
      'search-1',
      true
    );
  });

  it('keeps the search when deleting fails', async () => {
    vi.mocked(savedSearchesApi.remove).mockRejectedValue({
      code: 500,
      message: 'Server is down',
    });
    renderWithProviders(<SavedSearches />);
    const dialog = await openDialog();
    fireEvent.click(dialog.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Server is down')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Flats in Krakow' })
    ).toBeInTheDocument();
  });

  it('offers a retry when the list fails to load', async () => {
    vi.mocked(savedSearchesApi.findAll).mockRejectedValueOnce(
      new Error('down')
    );
    renderWithProviders(<SavedSearches />);
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));

    expect(
      await screen.findByRole('link', { name: 'Flats in Krakow' })
    ).toBeInTheDocument();
  });
});

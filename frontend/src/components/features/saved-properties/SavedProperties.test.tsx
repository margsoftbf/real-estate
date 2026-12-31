import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savedPropertiesApi } from '@/lib/saved-properties/api';
import { createProperty } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import SavedProperties from './SavedProperties';

vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'authenticated' }),
}));
vi.mock('@/lib/saved-properties/api', () => ({
  savedPropertiesApi: { findAll: vi.fn(), remove: vi.fn() },
}));

describe('SavedProperties', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('leads to the listings when nothing is saved', async () => {
    vi.mocked(savedPropertiesApi.findAll).mockResolvedValue([]);
    renderWithProviders(<SavedProperties />);

    expect(
      await screen.findByText('You have not saved any listings yet.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Browse homes for rent' })
    ).toHaveAttribute('href', '/rent');
  });

  it('takes a removed listing off the page', async () => {
    vi.mocked(savedPropertiesApi.findAll)
      .mockResolvedValueOnce([createProperty()])
      .mockResolvedValue([]);
    vi.mocked(savedPropertiesApi.remove).mockResolvedValue(undefined);
    renderWithProviders(<SavedProperties />);
    expect(await screen.findByText('Sunny flat')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove from saved' }));

    expect(
      await screen.findByText('You have not saved any listings yet.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Sunny flat')).not.toBeInTheDocument();
  });

  it('offers a retry when the list fails to load', async () => {
    vi.mocked(savedPropertiesApi.findAll)
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue([createProperty()]);
    renderWithProviders(<SavedProperties />);
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('Sunny flat')).toBeInTheDocument();
  });
});

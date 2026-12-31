import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUser } from '@/hooks/auth/useUser';
import { photosApi } from '@/lib/photos/api';
import { propertiesLandlordApi } from '@/lib/properties/for-landlord/api';
import AddListingPage from '@/pages/landlord/add-listing';
import EditListingPage from '@/pages/landlord/edit-listing/[slug]';
import {
  createListing,
  createPropertyEvent,
  createUser,
} from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import { UserRole } from '@/types/types';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('@/hooks/auth/useUser', () => ({
  useUser: vi.fn(),
  useLogout: vi.fn(),
}));
vi.mock('@/components/shared/LocationMap', () => ({ default: () => null }));
vi.mock('@/lib/photos/api', () => ({ photosApi: { upload: vi.fn() } }));
vi.mock('@/lib/properties/for-landlord/api', () => ({
  propertiesLandlordApi: { findOne: vi.fn(), findHistory: vi.fn() },
}));

const FOUR_MEGABYTES = 4 * 1024 * 1024;

const createPhoto = (name: string, type = 'image/png', size = 1) =>
  new File([new Uint8Array(size)], name, { type });

const choosePhotos = async (...files: File[]) => {
  const user = userEvent.setup({ applyAccept: false });
  await user.upload(await screen.findByLabelText('Photo files'), files);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useRouter, { partial: true }).mockReturnValue({
    pathname: '',
    query: { slug: 'sunny-flat' },
  });
  vi.mocked(useUser, { partial: true }).mockReturnValue({
    data: createUser(UserRole.LANDLORD),
    isLoading: false,
  });
  vi.mocked(photosApi.upload).mockImplementation(async ({ name }) => ({
    url: `http://localhost:3001/uploads/${name}`,
  }));
});

describe('photo upload', () => {
  it('blocks saving until the photos are on the list', async () => {
    let finishUpload = () => {};
    vi.mocked(photosApi.upload).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishUpload = () =>
            resolve({ url: 'http://localhost:3001/uploads/a.png' });
        })
    );
    renderWithProviders(<AddListingPage />);
    await choosePhotos(createPhoto('a.png'), createPhoto('b.png'));

    const save = screen.getByRole('button', { name: 'Create Listing' });
    expect(save).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Upload Photos' })
    ).toBeDisabled();
    expect(screen.getByText('Uploading photos...')).toBeInTheDocument();

    finishUpload();

    await waitFor(() => expect(save).toBeEnabled());
    expect(screen.getByLabelText('Photo 1 URL')).toHaveValue(
      'http://localhost:3001/uploads/a.png'
    );
    expect(screen.getByLabelText('Photo 2 URL')).toHaveValue(
      'http://localhost:3001/uploads/b.png'
    );
    expect(screen.queryByText('Uploading photos...')).not.toBeInTheDocument();
  });

  it.each([
    ['a wrong type', createPhoto('a.gif', 'image/gif'), /a\.gif: Only JPEG/],
    [
      'a file over 4 MB',
      createPhoto('big.png', 'image/png', FOUR_MEGABYTES + 1),
      /big\.png: The photo is larger than 4 MB/,
    ],
  ])('does not send %s', async (_, file, message) => {
    renderWithProviders(<AddListingPage />);
    await choosePhotos(file);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(photosApi.upload).not.toHaveBeenCalled();
  });

  it('accepts a file of exactly 4 MB', async () => {
    renderWithProviders(<AddListingPage />);
    await choosePhotos(createPhoto('a.png', 'image/png', FOUR_MEGABYTES));

    await waitFor(() =>
      expect(screen.getByLabelText('Photo 1 URL')).toHaveValue(
        'http://localhost:3001/uploads/a.png'
      )
    );
  });

  it('shows the API error and keeps the photos that were sent', async () => {
    vi.mocked(photosApi.upload).mockRejectedValueOnce({
      code: 413,
      message: 'File too large',
    });
    renderWithProviders(<AddListingPage />);
    await choosePhotos(createPhoto('a.png'), createPhoto('b.png'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'a.png: File too large'
    );
    expect(screen.getByLabelText('Photo 1 URL')).toHaveValue(
      'http://localhost:3001/uploads/b.png'
    );
    expect(
      screen.getByRole('button', { name: 'Create Listing' })
    ).toBeEnabled();
  });
});

describe('edit listing', () => {
  beforeEach(() => {
    vi.mocked(propertiesLandlordApi.findHistory).mockResolvedValue([
      createPropertyEvent({ changes: { price: { from: 900, to: 1000 } } }),
    ]);
  });

  it('explains a block and does not allow publishing', async () => {
    vi.mocked(propertiesLandlordApi.findOne).mockResolvedValue(
      createListing({ isActive: false, blockReason: 'Fake photos' })
    );
    renderWithProviders(<EditListingPage />);

    expect(await screen.findByText('Reason: Fake photos')).toBeInTheDocument();
    const publish = screen.getByRole('checkbox', { name: /^Active/ });
    expect(publish).toBeDisabled();
    expect(publish).not.toBeChecked();
    expect(publish).toHaveAccessibleDescription(/administrator unblocks it/);
  });

  it('does not allow publishing a rented home', async () => {
    vi.mocked(propertiesLandlordApi.findOne).mockResolvedValue(
      createListing({ isActive: false, availabilityStatus: 'rented' })
    );
    renderWithProviders(<EditListingPage />);

    const publish = await screen.findByRole('checkbox', { name: /^Active/ });
    expect(publish).toBeDisabled();
    expect(publish).toHaveAccessibleDescription(/end the rental/);
  });

  it('allows publishing when there is no block and shows the history', async () => {
    vi.mocked(propertiesLandlordApi.findOne).mockResolvedValue(
      createListing({ isActive: false })
    );
    renderWithProviders(<EditListingPage />);

    expect(
      await screen.findByText('Price changed from $900 to $1,000')
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /^Active/ })).toBeEnabled();
    expect(screen.queryByText(/^Reason:/)).not.toBeInTheDocument();
    expect(propertiesLandlordApi.findHistory).toHaveBeenCalledWith(
      'sunny-flat'
    );
  });
});

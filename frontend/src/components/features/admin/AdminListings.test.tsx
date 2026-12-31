import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  propertiesAdminApi,
  PropertyAdminDto,
} from '@/lib/properties/for-admin/api';
import { createAdminListing, createPropertyEvent } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import AdminListings from './AdminListings';

vi.mock('@/lib/properties/for-admin/api', () => ({
  propertiesAdminApi: {
    findAll: vi.fn(),
    findHistory: vi.fn(),
    block: vi.fn(),
    unblock: vi.fn(),
  },
}));

let listings: PropertyAdminDto[];
let totalPages: number;

const updateListing = (id: string, changes: Partial<PropertyAdminDto>) => {
  listings = listings.map((listing) =>
    listing.id === id ? { ...listing, ...changes } : listing
  );
};

const click = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name }));

const clickInDialog = (name: string) =>
  userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name })
  );

const findRow = async (title: string) =>
  within((await screen.findByText(title)).closest('tr')!);

describe('AdminListings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    totalPages = 1;
    listings = [
      createAdminListing(),
      createAdminListing({
        id: 'property-2',
        title: 'Old house',
        isActive: false,
        blockReason: 'Fake photos',
        owner: null,
      }),
      createAdminListing({
        id: 'property-3',
        title: null,
        isActive: false,
      }),
    ];
    vi.mocked(propertiesAdminApi.findAll).mockImplementation(
      async ({ page, limit = 20 }) => ({
        data: listings,
        meta: { currentPage: page, itemsPerPage: limit, totalPages },
        links: { current: '' },
      })
    );
    vi.mocked(propertiesAdminApi.block).mockImplementation(
      async (id, blockReason) =>
        updateListing(id, { isActive: false, blockReason })
    );
    vi.mocked(propertiesAdminApi.unblock).mockImplementation(async (id) =>
      updateListing(id, { blockReason: null })
    );
  });

  it('shows the owner and the state of each listing', async () => {
    renderWithProviders(<AdminListings />);

    const active = await findRow('Sunny flat');
    expect(active.getByText('owner@example.com')).toBeInTheDocument();
    expect(active.getByText('Active')).toBeInTheDocument();
    expect(active.getByRole('link')).toHaveAttribute(
      'href',
      '/properties/sunny-flat'
    );

    const blocked = await findRow('Old house');
    expect(blocked.getByText('No owner')).toBeInTheDocument();
    expect(blocked.getByText('Blocked')).toBeInTheDocument();
    expect(blocked.getByText('Fake photos')).toBeInTheDocument();
    expect(blocked.queryByRole('link')).not.toBeInTheDocument();

    const hidden = await findRow('Untitled Property');
    expect(hidden.getByText('Hidden')).toBeInTheDocument();
  });

  it('blocks a listing with a reason', async () => {
    renderWithProviders(<AdminListings />);
    await click('Block Sunny flat');
    await waitFor(() => expect(screen.getByLabelText('Reason')).toHaveFocus());
    await userEvent.keyboard(' Wrong price ');
    await clickInDialog('Block');

    expect(await screen.findByText('Listing blocked')).toBeInTheDocument();
    expect(propertiesAdminApi.block).toHaveBeenCalledExactlyOnceWith(
      'property-1',
      'Wrong price'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Wrong price')).toBeInTheDocument();
  });

  it('requires a reason', async () => {
    renderWithProviders(<AdminListings />);
    await click('Block Sunny flat');
    await userEvent.keyboard('  ');
    await clickInDialog('Block');

    expect(await screen.findByText('Reason is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Reason')).toHaveAccessibleDescription(
      'Reason is required'
    );
    expect(propertiesAdminApi.block).not.toHaveBeenCalled();
  });

  it('keeps the dialog and the reason when blocking fails', async () => {
    vi.mocked(propertiesAdminApi.block).mockRejectedValue({
      code: 50_001,
      message: 'Property not found',
    });
    renderWithProviders(<AdminListings />);
    await click('Block Sunny flat');
    await userEvent.keyboard('Wrong price');
    await clickInDialog('Block');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Property not found'
    );
    expect(screen.getByLabelText('Reason')).toHaveValue('Wrong price');
  });

  it('unblocks a listing and says that it stays hidden', async () => {
    renderWithProviders(<AdminListings />);
    await click('Unblock Old house');
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'It will stay hidden until its owner publishes it again.'
    );
    expect(propertiesAdminApi.unblock).not.toHaveBeenCalled();
    await clickInDialog('Unblock');

    expect(await screen.findByText('Listing unblocked')).toBeInTheDocument();
    expect(propertiesAdminApi.unblock).toHaveBeenCalledExactlyOnceWith(
      'property-2'
    );
    expect(
      await screen.findByRole('button', { name: 'Block Old house' })
    ).toBeInTheDocument();
  });

  it('shows why unblocking failed', async () => {
    vi.mocked(propertiesAdminApi.unblock).mockRejectedValue({
      code: 50_001,
      message: 'Property not found',
    });
    renderWithProviders(<AdminListings />);
    await click('Unblock Old house');
    await clickInDialog('Unblock');

    expect(await screen.findByText('Property not found')).toBeInTheDocument();
  });

  it('searches and filters from the first page', async () => {
    totalPages = 3;
    renderWithProviders(<AdminListings />);
    await click('Next page');
    await screen.findByText('Sunny flat');
    await userEvent.type(
      screen.getByLabelText('Search'),
      'owner@example.com{Enter}'
    );
    await click('Hidden or blocked');

    await waitFor(() =>
      expect(propertiesAdminApi.findAll).toHaveBeenLastCalledWith({
        page: 1,
        limit: 20,
        search: 'owner@example.com',
        filters: { isActive: false },
      })
    );
  });

  it('goes back when the last page disappears', async () => {
    totalPages = 2;
    vi.mocked(propertiesAdminApi.unblock).mockImplementation(async () => {
      totalPages = 1;
    });
    renderWithProviders(<AdminListings />);
    await click('Next page');
    await click('Unblock Old house');
    await clickInDialog('Unblock');

    await waitFor(() =>
      expect(propertiesAdminApi.findAll).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 })
      )
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Next page' })
      ).not.toBeInTheDocument()
    );
    expect(screen.getByText('Sunny flat')).toBeInTheDocument();
  });

  it('opens the history of a listing', async () => {
    vi.mocked(propertiesAdminApi.findHistory).mockResolvedValue([
      createPropertyEvent({ type: 'created' }),
    ]);
    renderWithProviders(<AdminListings />);
    await click('History of Old house');

    expect(
      screen.getByRole('dialog', { name: 'History of Old house' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Listing created')).toBeInTheDocument();
    expect(propertiesAdminApi.findHistory).toHaveBeenCalledExactlyOnceWith(
      'property-2'
    );
  });

  it('says when nothing matches', async () => {
    listings = [];
    renderWithProviders(<AdminListings />);

    expect(await screen.findByText(/No properties found/)).toBeInTheDocument();
  });

  it('offers a retry when the list fails to load', async () => {
    vi.mocked(propertiesAdminApi.findAll).mockRejectedValueOnce(
      new Error('down')
    );
    renderWithProviders(<AdminListings />);
    await click('Try Again');

    expect(await screen.findByText('Sunny flat')).toBeInTheDocument();
  });
});

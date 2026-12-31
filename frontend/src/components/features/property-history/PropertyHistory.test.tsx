import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropertyEventDto } from '@/lib/properties/history';
import { createPropertyEvent } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import { UserRole } from '@/types/types';
import PropertyHistory from './PropertyHistory';

const loadHistory = vi.fn<() => Promise<PropertyEventDto[]>>();

const renderHistory = () =>
  renderWithProviders(
    <PropertyHistory queryKey={['history']} loadHistory={loadHistory} />
  );

describe('PropertyHistory', () => {
  beforeEach(() => {
    loadHistory.mockReset();
  });

  it.each([
    ['price', 1000, 1250.5, 'Price changed from $1,000 to $1,250.5'],
    ['type', 'rent', 'sell', 'Type changed from for rent to for sale'],
    ['isActive', true, false, 'Published changed from yes to no'],
    ['title', null, 'Flat', 'Title set to "Flat"'],
    ['title', 'Flat', '', 'Title removed, was "Flat"'],
    ['latitude', 50.06, 0, 'Latitude changed from 50.06 to 0'],
    [
      'availabilityStatus',
      'a',
      'b',
      'Availability Status changed from "a" to "b"',
    ],
  ])(
    'describes a change of %s from %s to %s',
    async (field, from, to, text) => {
      loadHistory.mockResolvedValue([
        createPropertyEvent({ changes: { [field]: { from, to } } }),
      ]);
      renderHistory();

      expect(await screen.findByText(text)).toBeInTheDocument();
    }
  );

  it.each([
    ['description', 'Old text', 'New text', 'Description changed'],
    ['photos', [], ['https://example.com/a.jpg'], 'Photos changed'],
    ['features', null, { bedrooms: 2 }, 'Features changed'],
  ])('does not print the content of %s', async (field, from, to, text) => {
    loadHistory.mockResolvedValue([
      createPropertyEvent({ changes: { [field]: { from, to } } }),
    ]);
    renderHistory();

    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it.each([
    [UserRole.ADMIN, 'administrator'],
    [UserRole.LANDLORD, 'owner'],
    [null, 'deleted account'],
  ])('names the author with the role %s', async (actorRole, author) => {
    loadHistory.mockResolvedValue([
      createPropertyEvent({ type: 'blocked', actorRole }),
    ]);
    renderHistory();

    expect(await screen.findByText('Listing blocked')).toBeInTheDocument();
    expect(screen.getByText(new RegExp(author))).toBeInTheDocument();
  });

  it('says when there are no changes', async () => {
    loadHistory.mockResolvedValue([]);
    renderHistory();

    expect(
      await screen.findByText('No changes recorded yet.')
    ).toBeInTheDocument();
  });

  it('offers a retry when the history fails to load', async () => {
    loadHistory
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue([createPropertyEvent()]);
    renderHistory();
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('Listing updated')).toBeInTheDocument();
  });
});

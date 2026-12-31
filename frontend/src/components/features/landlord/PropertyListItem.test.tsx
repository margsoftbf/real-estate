import { fireEvent, render, screen } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropertyLandlordDto } from '@/lib/properties/for-landlord/api';
import { createListing } from '@/test/factories';
import { PropertyType } from '@/types/properties/public-types';
import PropertyListItem from './PropertyListItem';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));

const push = vi.fn();
const onDelete = vi.fn();

const renderItem = (overrides: Partial<PropertyLandlordDto> = {}) =>
  render(
    <PropertyListItem property={createListing(overrides)} onDelete={onDelete} />
  );

describe('PropertyListItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter, { partial: true }).mockReturnValue({ push });
  });

  it.each([
    ['View Property', '/properties/sunny-flat'],
    ['Edit Property', '/landlord/edit-listing/sunny-flat'],
  ])('opens the right page from "%s"', (button, path) => {
    renderItem();

    fireEvent.click(screen.getByTitle(button));

    expect(push).toHaveBeenCalledExactlyOnceWith(path);
  });

  it.each([
    [
      { saved: 2, inquiries: 1, applications: 3 },
      '2 saved, 1 question, 3 applications',
    ],
    [{ saved: 0, inquiries: 0, applications: 1 }, '1 application'],
  ])('shows how many people are interested: %o', (interest, text) => {
    renderItem({ interest });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('asks to delete the listing without leaving the page', () => {
    renderItem();

    fireEvent.click(screen.getByTitle('Delete Property'));

    expect(onDelete).toHaveBeenCalledExactlyOnceWith(
      'sunny-flat',
      'Sunny flat'
    );
    expect(push).not.toHaveBeenCalled();
  });

  it('uses a fallback name for a listing without a title', () => {
    renderItem({ title: null });

    fireEvent.click(screen.getByTitle('Delete Property'));

    expect(screen.getByRole('heading')).toHaveTextContent('Untitled Property');
    expect(onDelete).toHaveBeenCalledWith('sunny-flat', 'Untitled Property');
  });

  it.each([
    [PropertyType.RENT, 'RENT'],
    [PropertyType.SELL, 'SALE'],
  ])('labels a "%s" listing as %s', (type, label) => {
    renderItem({ type });

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each<[string, Partial<PropertyLandlordDto>]>([
    ['Blocked', { blockReason: 'Fake photos', availabilityStatus: 'rented' }],
    ['Rented', { availabilityStatus: 'rented' }],
    ['Sold', { availabilityStatus: 'rented', type: PropertyType.SELL }],
    ['Hidden', {}],
  ])('marks a listing as %s and does not link to it', (label, state) => {
    renderItem({ isActive: false, ...state });

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByTitle('View Property')).not.toBeInTheDocument();
  });

  it('shows only the features that are known', () => {
    renderItem({ features: { bedrooms: 3, bathrooms: 0 } });

    expect(screen.getByText('3 bed')).toBeInTheDocument();
    expect(screen.queryByText(/bath/)).not.toBeInTheDocument();
    expect(screen.queryByText(/m²/)).not.toBeInTheDocument();
  });
});

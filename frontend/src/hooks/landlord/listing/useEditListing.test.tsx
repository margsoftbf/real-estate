import { FormEvent } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  propertiesLandlordApi,
  PropertyLandlordDto,
} from '@/lib/properties/for-landlord/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import type { ApiError } from '@/types/api';
import { PropertyType } from '@/types/properties/public-types';
import { useEditListing } from './useEditListing';

const { showError } = vi.hoisted(() => ({ showError: vi.fn() }));

vi.mock('next/router', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ showSuccess: vi.fn(), showError }),
}));
vi.mock('@/lib/properties/for-landlord/api', () => ({
  propertiesLandlordApi: { findOne: vi.fn(), update: vi.fn() },
}));

const listing: PropertyLandlordDto = {
  slug: 'sunny-apartment',
  type: PropertyType.RENT,
  price: 1000,
  city: 'Krakow',
  country: 'Poland',
  title: 'Sunny apartment',
  photos: [],
  description: null,
  latitude: 50.06,
  longitude: 19.94,
  features: null,
  priceHistory: [],
  isPopular: false,
  isActive: true,
  availabilityStatus: 'available',
  blockReason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderEditListing = async () => {
  const client = new QueryClient();
  const hook = renderHook(() => useEditListing(listing.slug), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(hook.result.current.formData.city).toBe('Krakow'));

  return { ...hook, client };
};

const submitEvent = { preventDefault: vi.fn() } as unknown as FormEvent;

describe('useEditListing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    let stored = listing;
    vi.mocked(propertiesLandlordApi.findOne).mockImplementation(
      async () => stored
    );
    vi.mocked(propertiesLandlordApi.update).mockImplementation(
      async (_slug, { price = stored.price }) => {
        stored = { ...stored, price };
        return stored;
      }
    );
  });

  it('refreshes the public lists after a price change', async () => {
    const publicList = propertyQueryKeys.byType('rent', { page: 1 });
    const { result, client } = await renderEditListing();
    client.setQueryData(publicList, []);

    await act(() => result.current.handlePriceChange(1200, 'Market change'));

    await waitFor(() =>
      expect(client.getQueryState(publicList)?.isInvalidated).toBe(true)
    );
  });

  it('keeps unsaved edits when only the price is updated', async () => {
    const { result } = await renderEditListing();

    act(() => result.current.handleChange('title', 'A brand new title'));
    await act(() => result.current.handlePriceChange(1200, 'Market change'));
    await waitFor(() => expect(result.current.property?.price).toBe(1200));

    expect(result.current.formData).toMatchObject({
      title: 'A brand new title',
      price: 1200,
    });
  });

  it('confirms a price change only after it is saved', async () => {
    const onSaved = vi.fn();
    const { result } = await renderEditListing();

    vi.mocked(propertiesLandlordApi.update).mockRejectedValueOnce(
      new Error('Server error')
    );
    await act(() => result.current.handlePriceChange(1200, 'Demand', onSaved));
    await waitFor(() => expect(showError).toHaveBeenCalledOnce());
    expect(onSaved).not.toHaveBeenCalled();

    await act(() => result.current.handlePriceChange(1200, 'Demand', onSaved));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  });

  it('brings back the unsaved price when a price change fails', async () => {
    const { result } = await renderEditListing();
    vi.mocked(propertiesLandlordApi.update).mockRejectedValueOnce(
      new Error('Server error')
    );

    act(() => result.current.handleChange('price', 1100));
    await act(() => result.current.handlePriceChange(1200, 'Demand'));
    await waitFor(() => expect(showError).toHaveBeenCalledOnce());

    expect(result.current.formData.price).toBe(1100);
    expect(result.current.property?.price).toBe(1000);
  });

  it('sends only changed fields and clears the map position when a city is typed by hand', async () => {
    const { result } = await renderEditListing();

    act(() => result.current.handleCity('Gdansk'));
    await act(() => result.current.handleSubmit(submitEvent));

    await waitFor(() =>
      expect(propertiesLandlordApi.update).toHaveBeenCalledWith(listing.slug, {
        city: 'Gdansk',
        latitude: null,
        longitude: null,
      })
    );
  });

  it.each([
    ['saves the old price again after a price change', 'price', 1000],
    ['does not resend an applied price', 'title', 'A brand new title'],
  ])('%s', async (_name, field, value) => {
    const { result } = await renderEditListing();

    await act(() => result.current.handlePriceChange(1200, 'Market change'));
    await waitFor(() => expect(result.current.isSubmitting).toBe(false));
    act(() => result.current.handleChange(field, value));
    await act(() => result.current.handleSubmit(submitEvent));

    await waitFor(() =>
      expect(propertiesLandlordApi.update).toHaveBeenLastCalledWith(
        listing.slug,
        { [field]: value }
      )
    );
  });

  it.each<[string, ApiError, Partial<PropertyLandlordDto>]>([
    [
      'an administrator blocks it',
      { code: 50_008, message: 'An administrator blocked this listing' },
      { blockReason: 'Fake photos' },
    ],
    [
      'it is rented',
      { code: 50_009, message: 'This listing is rented' },
      { availabilityStatus: 'rented' },
    ],
  ])('stops publishing an open listing after %s', async (_, error, state) => {
    const { result } = await renderEditListing();
    vi.mocked(propertiesLandlordApi.update).mockRejectedValueOnce(error);
    vi.mocked(propertiesLandlordApi.findOne).mockResolvedValue({
      ...listing,
      isActive: false,
      ...state,
    });

    act(() => result.current.handleChange('title', 'A brand new title'));
    await act(() => result.current.handleSubmit(submitEvent));
    await waitFor(() => expect(result.current.property).toMatchObject(state));

    expect(showError).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(result.current.formData).toMatchObject({
      title: 'A brand new title',
      isActive: false,
    });
  });

  it('shows a message when validation fails', async () => {
    const { result } = await renderEditListing();

    act(() => result.current.handleChange('title', 'Short'));
    await act(() => result.current.handleSubmit(submitEvent));

    expect(showError).toHaveBeenCalledWith(
      'Please fix the validation errors before submitting'
    );
    expect(propertiesLandlordApi.update).not.toHaveBeenCalled();
  });
});

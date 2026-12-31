import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { validateUpdateListing } from '@/validation/listingValidation';
import { useListingForm } from './useListingForm';

const listing = {
  title: 'Sunny apartment',
  price: 1000,
  city: 'Krakow',
  latitude: 50.06,
  longitude: 19.94,
  photos: ['https://example.com/a.jpg'],
};

describe('useListingForm', () => {
  it('drops old coordinates when the new city has none', () => {
    const { result } = renderHook(() => useListingForm(listing));

    act(() => result.current.handlers.handleCity('Gdansk'));

    expect(result.current.formData.latitude).toBeUndefined();
  });

  it('accepts Polish letters in the city name', () => {
    const { result } = renderHook(() => useListingForm(listing));

    act(() => result.current.handlers.handleChange('city', 'Łódź'));

    expect(result.current.validationErrors).toEqual({});
  });

  it('shows a field error and clears it once the value is valid', () => {
    const { result } = renderHook(() => useListingForm(listing));

    act(() => result.current.handlers.handleChange('title', 'Short'));
    expect(result.current.validationErrors.title).toBeDefined();

    act(() => result.current.handlers.handleChange('title', 'A longer title'));
    expect(result.current.validationErrors).toEqual({});
  });

  it('shows a photo error next to the wrong photo, not the empty one', () => {
    const { result } = renderHook(() =>
      useListingForm({ ...listing, photos: ['', 'wrong'] })
    );

    const { errors } = validateUpdateListing(result.current.getSubmitData());
    act(() => result.current.showValidationErrors(errors));

    expect(result.current.validationErrors).toEqual({
      'photos.1': 'Invalid photo URL',
    });
  });

  it('accepts a cleared year of construction', () => {
    const { result } = renderHook(() => useListingForm(listing));

    act(() => result.current.handlers.handleFeature('yearBuilt', 1500));
    expect(result.current.validationErrors['features.yearBuilt']).toBeDefined();
    act(() => result.current.handlers.handleFeature('yearBuilt', undefined));

    expect(result.current.validationErrors).toEqual({});
    expect(validateUpdateListing(result.current.getSubmitData()).isValid).toBe(
      true
    );
  });

  it('does not submit empty photo fields', () => {
    const { result } = renderHook(() => useListingForm(listing));

    act(() => result.current.handlers.addPhoto());

    expect(result.current.formData.photos).toHaveLength(2);
    expect(result.current.getSubmitData().photos).toEqual(listing.photos);
  });
});

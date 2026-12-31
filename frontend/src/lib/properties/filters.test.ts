import { describe, expect, it } from 'vitest';
import {
  fromModalFilters,
  fromUrlParams,
  suggestSearchName,
  toFilterParam,
  toModalFilters,
} from './filters';

describe('suggestSearchName', () => {
  it('describes the search and the filters', () => {
    expect(
      suggestSearchName('Krakow', { maxPrice: 0, petsAllowed: false })
    ).toBe('Krakow, Max Price: 0, Pets Allowed: No');
  });

  it('fits the length accepted by the API', () => {
    expect(suggestSearchName('a'.repeat(300), {})).toHaveLength(100);
  });
});

describe('toModalFilters', () => {
  it('fills every missing filter with an empty value', () => {
    const modalFilters = toModalFilters({});

    expect(modalFilters.minPrice).toBe('');
    expect(modalFilters.city).toBe('');
    expect(modalFilters.balcony).toBeNull();
  });

  it('keeps zero and false instead of treating them as missing', () => {
    const modalFilters = toModalFilters({ minPrice: 0, balcony: false });

    expect(modalFilters.minPrice).toBe('0');
    expect(modalFilters.balcony).toBe(false);
  });
});

describe('fromModalFilters', () => {
  it('returns no filters for an untouched modal', () => {
    expect(fromModalFilters(toModalFilters({}))).toEqual({});
  });

  it('restores the filters passed to the modal', () => {
    const filters = {
      minPrice: 500,
      maxBedrooms: 3,
      city: 'Krakow',
      homeType: 'apartment' as const,
      garage: true,
      balcony: false,
    };

    expect(fromModalFilters(toModalFilters(filters))).toEqual(filters);
  });

  it('drops a value that is not a number', () => {
    expect(
      fromModalFilters({ ...toModalFilters({}), minPrice: 'cheap' })
    ).toEqual({});
  });
});

describe('fromUrlParams', () => {
  it('parses each filter to its own type', () => {
    expect(
      fromUrlParams({ minPrice: '500', garage: 'false', city: 'Krakow' })
    ).toEqual({ minPrice: 500, garage: false, city: 'Krakow' });
  });

  it('ignores unknown, empty and repeated params', () => {
    expect(
      fromUrlParams({ utm_source: 'ad', city: '', minPrice: ['1', '2'] })
    ).toEqual({});
  });
});

describe('toFilterParam', () => {
  it.each([
    ['minPrice', 500, 'filter.price', '$gte:500'],
    ['maxPrice', 900, 'filter.price', '$lte:900'],
    ['minParkingSpaces', 1, 'filter.features.parkingSpaces$gte', '1'],
    ['maxYearBuilt', 2020, 'filter.features.yearBuilt$lte', '2020'],
    ['washerDryer', false, 'filter.features.washerDryer', 'false'],
    ['city', 'Krakow', 'filter.city', 'Krakow'],
    ['isPopular', true, 'filter.isPopular', 'true'],
  ])('maps %s to the backend query', (key, value, name, expected) => {
    expect(toFilterParam(key, value)).toEqual([name, expected]);
  });
});

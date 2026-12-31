import { describe, expect, it } from 'vitest';
import { PropertyType } from '@/types/properties/public-types';
import { buildPropertyQueryString } from './query';

const parse = (query: Parameters<typeof buildPropertyQueryString>[0]) =>
  Array.from(new URLSearchParams(buildPropertyQueryString(query)));

describe('buildPropertyQueryString', () => {
  it('returns an empty string when nothing is requested', () => {
    expect(buildPropertyQueryString({})).toBe('');
  });

  it('adds pagination and search', () => {
    expect(parse({ page: 2, limit: 10, search: 'old town' })).toEqual([
      ['page', '2'],
      ['limit', '10'],
      ['search', 'old town'],
    ]);
  });

  it('sends both price bounds under the same name', () => {
    expect(parse({ filters: { minPrice: 500, maxPrice: 900 } })).toEqual([
      ['filter.price', '$gte:500'],
      ['filter.price', '$lte:900'],
    ]);
  });

  it('keeps false and zero but skips missing values', () => {
    expect(
      parse({
        filters: {
          type: PropertyType.RENT,
          minParkingSpaces: 0,
          garage: false,
          city: undefined,
        },
      })
    ).toEqual([
      ['filter.type', 'rent'],
      ['filter.features.parkingSpaces$gte', '0'],
      ['filter.features.garage', 'false'],
    ]);
  });
});

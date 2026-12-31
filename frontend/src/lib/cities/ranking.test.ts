import { describe, expect, it } from 'vitest';
import { getCityName, rankCityResults } from './ranking';
import type { CityResult } from './search';

let nextPlaceId = 1;

const createResult = (
  displayName: string,
  overrides: Partial<CityResult> = {}
): CityResult => ({
  display_name: displayName,
  lat: '50.06',
  lon: '19.94',
  place_id: nextPlaceId++,
  type: 'city',
  importance: 0.5,
  ...overrides,
});

const rankNames = (results: CityResult[], query: string) =>
  rankCityResults(results, query).map(getCityName);

describe('rankCityResults', () => {
  it('puts an exact match first, then names starting with the query', () => {
    const results = [
      createResult('New York, USA', { importance: 0.9 }),
      createResult('Yorkton, Canada'),
      createResult('York, England', { importance: 0.1 }),
    ];

    expect(rankNames(results, 'York')).toEqual(['York', 'Yorkton', 'New York']);
  });

  it('prefers cities over towns and then more important places', () => {
    const results = [
      createResult('Parkville, A', { type: 'town', importance: 0.9 }),
      createResult('Parkland, B', { importance: 0.2 }),
      createResult('Parker, C', { importance: 0.6 }),
    ];

    expect(rankNames(results, 'park')).toEqual([
      'Parker',
      'Parkland',
      'Parkville',
    ]);
  });

  it('keeps the first of the places that share a name', () => {
    const first = createResult('Springfield, Illinois');
    const second = createResult('Springfield, Ohio', { importance: 0.9 });

    expect(rankCityResults([first, second], 'spring')).toEqual([first]);
  });

  it('drops villages and unimportant places that do not start with the query', () => {
    const results = [
      createResult('Old Oak, Oak Village, USA'),
      createResult('Royal Oak, USA', { type: 'hamlet', importance: 0.3 }),
      createResult('Oakham, Village of Rutland, England', { type: 'hamlet' }),
    ];

    expect(rankNames(results, 'oak')).toEqual(['Oakham']);
  });

  it('returns at most six suggestions', () => {
    const results = Array.from({ length: 8 }, (_, index) =>
      createResult(`Lake ${index}, USA`)
    );

    expect(rankCityResults(results, 'lake')).toHaveLength(6);
  });
});

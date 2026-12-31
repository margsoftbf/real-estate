import { validateSync } from 'class-validator';
import { IsPropertyFeatures } from './is-property-features.decorator';

class Listing {
  @IsPropertyFeatures()
  features: unknown;
}

const isValid = (features: unknown): boolean =>
  validateSync(Object.assign(new Listing(), { features })).length === 0;

describe('IsPropertyFeatures', () => {
  it.each([
    {},
    { bedrooms: 0, homeType: 'studio', balcony: false },
    { homeType: null, area: null },
    { sauna: true, view: 'sea' },
  ])('accepts %j', (features) => {
    expect(isValid(features)).toBe(true);
  });

  it.each([
    'balcony',
    ['balcony'],
    { homeType: 1 },
    { heating: true },
    { furnished: 'false' },
    { bedrooms: '2' },
    { balcony: { floor: 2 } },
    { rooms: [1, 2] },
  ])('rejects %j', (features) => {
    expect(isValid(features)).toBe(false);
  });
});

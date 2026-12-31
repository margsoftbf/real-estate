import { createMockProperty } from '../../../../test/test-helpers';
import { findPropertyChanges } from './property-changes';

describe('findPropertyChanges', () => {
  const property = createMockProperty({
    title: 'Old title',
    price: '2500.00' as unknown as number,
    features: { bedrooms: 2, balcony: true },
    description: null,
  });

  it('lists only the fields with another value', () => {
    expect(
      findPropertyChanges(property, {
        title: 'New title',
        city: property.city,
        isActive: undefined,
      }),
    ).toEqual({ title: { from: 'Old title', to: 'New title' } });
  });

  it('compares decimals by value', () => {
    expect(findPropertyChanges(property, { price: 2500 })).toEqual({});
    expect(findPropertyChanges(property, { price: 2600 })).toEqual({
      price: { from: 2500, to: 2600 },
    });
  });

  it('compares nested values regardless of key order', () => {
    expect(
      findPropertyChanges(property, {
        features: { balcony: true, bedrooms: 2 },
      }),
    ).toEqual({});
  });

  it('records a cleared value as null', () => {
    expect(findPropertyChanges(property, { title: null })).toEqual({
      title: { from: 'Old title', to: null },
    });
  });
});

import { SelectQueryBuilder } from 'typeorm';
import { createPropertyQueryBuilder } from '../../../test/test-helpers';
import { Property } from './entities/property.entity';
import { applyPropertyFilters } from './property.filters';

describe('applyPropertyFilters', () => {
  let builder: SelectQueryBuilder<Property>;

  beforeEach(() => {
    builder = createPropertyQueryBuilder();
  });

  it('applies a single price bound', () => {
    applyPropertyFilters(builder, { price: '$lte:3200' });

    expect(builder.andWhere).toHaveBeenCalledTimes(1);
    expect(builder.andWhere).toHaveBeenCalledWith(
      'property.price <= :maxPrice',
      { maxPrice: 3200 },
    );
  });

  it('applies both price bounds when the query repeats the filter', () => {
    applyPropertyFilters(builder, { price: ['$gte:500', '$lte:1500.50'] });

    expect(builder.andWhere).toHaveBeenCalledWith(
      'property.price >= :minPrice',
      { minPrice: 500 },
    );
    expect(builder.andWhere).toHaveBeenCalledWith(
      'property.price <= :maxPrice',
      { maxPrice: 1500.5 },
    );
  });

  it('applies both inclusive bounds to a numeric feature', () => {
    applyPropertyFilters(builder, {
      'features.area$gte': '40',
      'features.area$lte': '120',
    });

    expect(builder.andWhere).toHaveBeenCalledWith(
      expect.stringMatching(/::numeric END\) >= :minarea$/),
      { minarea: 40 },
    );
    expect(builder.andWhere).toHaveBeenCalledWith(
      expect.stringMatching(/::numeric END\) <= :maxarea$/),
      { maxarea: 120 },
    );
  });

  it('accepts zero as a bound', () => {
    applyPropertyFilters(builder, { 'features.parkingSpaces$lte': '0' });

    expect(builder.andWhere).toHaveBeenCalledWith(expect.any(String), {
      maxparkingSpaces: 0,
    });
  });

  it('includes listings without the feature when filtering for false', () => {
    applyPropertyFilters(builder, { 'features.furnished': 'false' });

    expect(builder.andWhere).toHaveBeenCalledWith(
      "(property.features->>'furnished' = 'false' OR property.features->>'furnished' IS NULL)",
    );
  });

  it('binds text as a parameter and keeps it out of the SQL', () => {
    const homeType = "owner's studio";

    applyPropertyFilters(builder, { 'features.homeType': homeType });

    expect(builder.andWhere).toHaveBeenCalledWith(
      "property.features->>'homeType' = :homeType",
      { homeType },
    );
  });

  it.each<Record<string, string> | undefined>([
    undefined,
    {},
    { price: '$gte:cheap' },
    { price: '$eq:500' },
    { 'features.area$gte': 'large' },
    { 'features.unknown': 'true' },
  ])('adds no conditions for %p', (filters) => {
    applyPropertyFilters(builder, filters);

    expect(builder.andWhere).not.toHaveBeenCalled();
  });
});

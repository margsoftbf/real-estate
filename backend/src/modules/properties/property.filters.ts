import { SelectQueryBuilder } from 'typeorm';
import { Property } from './entities/property.entity';

type PropertyQueryBuilder = SelectQueryBuilder<Property>;
type QueryFilters = Record<string, string | string[]>;

const PRICE_CONDITIONS = new Map([
  ['$gte', { sql: 'property.price >= :minPrice', parameter: 'minPrice' }],
  ['$lte', { sql: 'property.price <= :maxPrice', parameter: 'maxPrice' }],
]);

const BOOLEAN_FEATURES = [
  'balcony',
  'furnished',
  'garden',
  'garage',
  'elevator',
  'airConditioning',
  'petsAllowed',
  'smokingAllowed',
  'dishwasher',
  'washerDryer',
  'internet',
  'cable',
] as const;

const TEXT_FEATURES = ['homeType', 'laundry', 'heating'] as const;

const RANGE_FEATURES = [
  'bedrooms',
  'bathrooms',
  'area',
  'parkingSpaces',
  'yearBuilt',
] as const;

export const applyPropertyFilters = (
  queryBuilder: PropertyQueryBuilder,
  filters: QueryFilters = {},
): void => {
  applyPriceFilter(queryBuilder, filters);
  applyPopularFilter(queryBuilder, filters);
  applyBooleanFeatureFilters(queryBuilder, filters);
  applyTextFeatureFilters(queryBuilder, filters);
  applyRangeFeatureFilters(queryBuilder, filters);
};

const applyPriceFilter = (
  queryBuilder: PropertyQueryBuilder,
  filters: QueryFilters,
): void => {
  for (const priceFilter of [filters.price ?? []].flat()) {
    const [operator, value] = priceFilter.split(':');
    const condition = PRICE_CONDITIONS.get(operator);
    const price = Number.parseFloat(value);

    if (condition && !Number.isNaN(price)) {
      queryBuilder.andWhere(condition.sql, { [condition.parameter]: price });
    }
  }
};

const applyPopularFilter = (
  queryBuilder: PropertyQueryBuilder,
  { isPopular }: QueryFilters,
): void => {
  if (isPopular !== undefined) {
    queryBuilder.andWhere('property.isPopular = :isPopular', {
      isPopular: isPopular.toString() === 'true',
    });
  }
};

const applyBooleanFeatureFilters = (
  queryBuilder: PropertyQueryBuilder,
  filters: QueryFilters,
): void => {
  for (const feature of BOOLEAN_FEATURES) {
    const value = filters[`features.${feature}`];

    if (value === undefined) {
      continue;
    }

    queryBuilder.andWhere(
      value.toString() === 'false'
        ? `(property.features->>'${feature}' = 'false' OR property.features->>'${feature}' IS NULL)`
        : `property.features->>'${feature}' = 'true'`,
    );
  }
};

const applyTextFeatureFilters = (
  queryBuilder: PropertyQueryBuilder,
  filters: QueryFilters,
): void => {
  for (const feature of TEXT_FEATURES) {
    const value = filters[`features.${feature}`];

    if (value) {
      queryBuilder.andWhere(`property.features->>'${feature}' = :${feature}`, {
        [feature]: value.toString(),
      });
    }
  }
};

// Features are free-form JSON, so a non-numeric value must not break the cast.
const toNumericColumn = (feature: string): string =>
  `(CASE WHEN property.features->>'${feature}' ~ '^[0-9]+([.][0-9]+)?$' THEN (property.features->>'${feature}')::numeric END)`;

const applyRangeFeatureFilters = (
  queryBuilder: PropertyQueryBuilder,
  filters: QueryFilters,
): void => {
  for (const feature of RANGE_FEATURES) {
    const column = toNumericColumn(feature);
    const min = Number.parseFloat(String(filters[`features.${feature}$gte`]));
    const max = Number.parseFloat(String(filters[`features.${feature}$lte`]));

    if (!Number.isNaN(min)) {
      queryBuilder.andWhere(`${column} >= :min${feature}`, {
        [`min${feature}`]: min,
      });
    }

    if (!Number.isNaN(max)) {
      queryBuilder.andWhere(`${column} <= :max${feature}`, {
        [`max${feature}`]: max,
      });
    }
  }
};

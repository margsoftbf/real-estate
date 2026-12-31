import { toFieldLabel } from '@/utils/fieldLabel';
import { PropertyFilters } from './query';

const NUMBER_FILTERS = [
  'minPrice',
  'maxPrice',
  'minBedrooms',
  'maxBedrooms',
  'minBathrooms',
  'maxBathrooms',
  'minArea',
  'maxArea',
  'minParkingSpaces',
  'maxParkingSpaces',
  'minYearBuilt',
  'maxYearBuilt',
] as const;

const TEXT_FILTERS = ['city', 'homeType', 'laundry', 'heating'] as const;

const BOOLEAN_FILTERS = [
  'furnished',
  'petsAllowed',
  'smokingAllowed',
  'balcony',
  'garden',
  'garage',
  'elevator',
  'airConditioning',
  'dishwasher',
  'washerDryer',
  'internet',
  'cable',
] as const;

type NumberFilter = (typeof NUMBER_FILTERS)[number];
type TextFilter = (typeof TEXT_FILTERS)[number];
export type BooleanFilter = (typeof BOOLEAN_FILTERS)[number];

export type PropertyModalFilters = Record<NumberFilter | TextFilter, string> &
  Record<BooleanFilter, boolean | null>;

const buildRecord = <Key extends string, Value>(
  keys: readonly Key[],
  getValue: (key: Key) => Value
) =>
  Object.fromEntries(keys.map((key) => [key, getValue(key)])) as Record<
    Key,
    Value
  >;

const assignNumber = (
  filters: PropertyFilters,
  key: NumberFilter,
  value: string
) => {
  if (value !== '' && !Number.isNaN(Number(value))) {
    filters[key] = Number(value);
  }
};

export const toModalFilters = (
  filters: PropertyFilters
): PropertyModalFilters => ({
  ...buildRecord(NUMBER_FILTERS, (key) => filters[key]?.toString() ?? ''),
  ...buildRecord(TEXT_FILTERS, (key) => filters[key] ?? ''),
  ...buildRecord(BOOLEAN_FILTERS, (key) => filters[key] ?? null),
});

export const fromModalFilters = (
  modalFilters: PropertyModalFilters
): PropertyFilters => {
  const filters: PropertyFilters = {};

  NUMBER_FILTERS.forEach((key) =>
    assignNumber(filters, key, modalFilters[key])
  );
  TEXT_FILTERS.forEach((key) => {
    if (modalFilters[key]) {
      Object.assign(filters, { [key]: modalFilters[key] });
    }
  });
  BOOLEAN_FILTERS.forEach((key) => {
    filters[key] = modalFilters[key] ?? undefined;
  });

  return removeEmptyFilters(filters);
};

export const fromUrlParams = (
  params: Record<string, string | string[] | undefined>
): PropertyFilters => {
  const filters: PropertyFilters = {};

  Object.entries(params).forEach(([key, value]) => {
    if (typeof value !== 'string' || value === '') {
      return;
    }

    if (isOneOf(NUMBER_FILTERS, key)) {
      assignNumber(filters, key, value);
    } else if (isOneOf(BOOLEAN_FILTERS, key) || key === 'isPopular') {
      filters[key] = value === 'true';
    } else if (isOneOf(TEXT_FILTERS, key)) {
      Object.assign(filters, { [key]: value });
    }
  });

  return filters;
};

export const removeEmptyFilters = (filters: PropertyFilters): PropertyFilters =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );

export const describeFilter = (
  key: string,
  value: string | number | boolean
): string => {
  const label = toFieldLabel(key);

  if (typeof value === 'boolean') {
    return `${label}: ${value ? 'Yes' : 'No'}`;
  }

  return `${label}: ${value}`;
};

const MAX_SEARCH_NAME_LENGTH = 100;

export const suggestSearchName = (
  search: string,
  filters: PropertyFilters
): string =>
  [
    search,
    ...Object.entries(filters).map(([key, value]) =>
      describeFilter(key, value ?? '')
    ),
  ]
    .filter(Boolean)
    .join(', ')
    .slice(0, MAX_SEARCH_NAME_LENGTH);

const TOP_LEVEL_FIELDS = ['type', 'city', 'isPopular', 'isActive'] as const;
const RANGE_FILTER_PATTERN = /^(min|max)(.+)$/;

export const toFilterParam = (
  key: string,
  value: string | number | boolean
): [name: string, value: string] => {
  const range = key.match(RANGE_FILTER_PATTERN);

  if (range) {
    const operator = range[1] === 'min' ? '$gte' : '$lte';
    const field = range[2].charAt(0).toLowerCase() + range[2].slice(1);

    return field === 'price'
      ? ['filter.price', `${operator}:${value}`]
      : [`filter.features.${field}${operator}`, value.toString()];
  }

  return [
    isOneOf(TOP_LEVEL_FIELDS, key) ? `filter.${key}` : `filter.features.${key}`,
    value.toString(),
  ];
};

function isOneOf<Key extends string>(
  keys: readonly Key[],
  key: string
): key is Key {
  return keys.some((candidate) => candidate === key);
}

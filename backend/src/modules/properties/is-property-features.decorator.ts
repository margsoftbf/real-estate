import { isObject, ValidateBy } from 'class-validator';

const FEATURE_TYPES = new Map([
  ...['homeType', 'laundry', 'heating', 'dateAvailable'].map(
    (name) => [name, 'string'] as const,
  ),
  ...['bedrooms', 'bathrooms', 'area', 'parkingSpaces', 'yearBuilt'].map(
    (name) => [name, 'number'] as const,
  ),
  ...[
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
  ].map((name) => [name, 'boolean'] as const),
]);
const PLAIN_TYPES = new Set(['string', 'number', 'boolean']);

const isFeature = ([name, value]: [string, unknown]): boolean => {
  if (value === null || value === undefined) {
    return true;
  }

  const expectedType = FEATURE_TYPES.get(name);

  return expectedType
    ? typeof value === expectedType
    : PLAIN_TYPES.has(typeof value);
};

/** Accepts any feature name, because owners can add their own, but only plain values. */
export const IsPropertyFeatures = (): PropertyDecorator =>
  ValidateBy({
    name: 'isPropertyFeatures',
    validator: {
      validate: (value: unknown) =>
        isObject(value) &&
        !Array.isArray(value) &&
        Object.entries(value).every((feature) => isFeature(feature)),
      defaultMessage: () =>
        'features must contain only plain values of the right type',
    },
  });

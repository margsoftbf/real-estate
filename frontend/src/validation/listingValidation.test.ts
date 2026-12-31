import { describe, expect, it } from 'vitest';
import { PropertyType } from '@/types/properties/public-types';
import {
  fieldValidationSchemas,
  validateCreateListing,
  validateField,
  validateUpdateListing,
} from './listingValidation';

const listing = {
  type: PropertyType.RENT,
  price: 1000,
  city: 'Łódź',
  country: "Côte d'Ivoire",
  title: 'Sunny apartment',
};

const fullListing = {
  ...listing,
  latitude: 90,
  longitude: -180,
  description: '',
  photos: ['https://example.com/a.jpg'],
  features: { bedrooms: 1, bathrooms: 1, homeType: 'studio', garden: true },
  isPopular: false,
  isActive: true,
};

const nextYear = new Date().getFullYear() + 1;

const invalidFields: [string, object, string][] = [
  ['price', { price: 0 }, 'Price must be greater than 0'],
  ['price', { type: PropertyType.SELL, price: 100000000 }, 'Price is too high'],
  ['price', { price: '1000' }, 'Expected number, received string'],
  ['city', { city: '' }, 'City name contains invalid characters'],
  ['city', { city: 'a'.repeat(101) }, 'City name is too long'],
  ['city', { city: 'Krakow 1' }, 'City name contains invalid characters'],
  ['country', { country: '' }, 'Country name contains invalid characters'],
  ['country', { country: 'a'.repeat(101) }, 'Country name is too long'],
  ['country', { country: 'PL1' }, 'Country name contains invalid characters'],
  ['latitude', { latitude: -91 }, 'Latitude must be between -90 and 90'],
  ['latitude', { latitude: 91 }, 'Latitude must be between -90 and 90'],
  ['longitude', { longitude: -181 }, 'Longitude must be between -180 and 180'],
  ['longitude', { longitude: 181 }, 'Longitude must be between -180 and 180'],
  ['title', { title: '' }, 'Title must be at least 10 characters'],
  ['title', { title: 'a'.repeat(201) }, 'Title is too long'],
  ['description', { description: 'a'.repeat(2001) }, 'Description is too long'],
  ['photos.0', { photos: ['photo'] }, 'Invalid photo URL'],
  [
    'photos',
    { photos: Array(31).fill('https://example.com/a.jpg') },
    'Maximum 30 photos allowed',
  ],
  [
    'features.bedrooms',
    { features: { bedrooms: -1 } },
    'Bedrooms must be 0 or greater',
  ],
  [
    'features.bathrooms',
    { features: { bathrooms: -1 } },
    'Bathrooms must be 0 or greater',
  ],
  ['features.area', { features: { area: -1 } }, 'Area must be 0 or greater'],
  [
    'features.parkingSpaces',
    { features: { parkingSpaces: -1 } },
    'Parking spaces must be 0 or greater',
  ],
  [
    'features.yearBuilt',
    { features: { yearBuilt: 1799 } },
    'Year built must be after 1800',
  ],
  [
    'features.yearBuilt',
    { features: { yearBuilt: nextYear + 1 } },
    'Year built cannot be in the future',
  ],
  [
    'features.garden',
    { features: { garden: 'yes' } },
    'Expected boolean, received string',
  ],
  ['isActive', { isActive: null }, 'Expected boolean, received null'],
];

const crossFieldRules: [string, object, string][] = [
  ['price', { price: 50001 }, 'Price seems unrealistic for the property type'],
  [
    'price',
    { type: PropertyType.SELL, price: 999 },
    'Price seems unrealistic for the property type',
  ],
  [
    'features.bathrooms',
    { features: { bedrooms: 1 } },
    'Properties with bedrooms should have at least one bathroom',
  ],
];

const invalidValues: [
  keyof typeof fieldValidationSchemas,
  string | number,
  string,
][] = [
  ['title', '', 'Title is required'],
  ['title', 'Short', 'Title must be at least 10 characters'],
  ['price', 0, 'Price must be greater than 0'],
  ['city', '', 'City is required'],
  ['country', '', 'Country is required'],
  ['description', 'a'.repeat(2001), 'Description is too long'],
  ['photoUrl', 'photo', 'Invalid photo URL'],
  ['bedrooms', -1, 'Bedrooms must be 0 or greater'],
  ['bathrooms', -1, 'Bathrooms must be 0 or greater'],
  ['area', -1, 'Area must be 0 or greater'],
  ['parkingSpaces', -1, 'Parking spaces must be 0 or greater'],
  ['yearBuilt', 1799, 'Year built must be after 1800'],
  ['yearBuilt', nextYear + 1, 'Year built cannot be in the future'],
];

describe.each([
  ['validateCreateListing', validateCreateListing],
  ['validateUpdateListing', validateUpdateListing],
])('%s', (_name, validate) => {
  it.each([listing, fullListing])('accepts a valid listing', (data) => {
    expect(validate(data)).toEqual({ isValid: true, errors: {} });
  });

  it.each(invalidFields)(
    'rejects invalid %s (case %#)',
    (path, change, message) => {
      expect(validate({ ...listing, ...change })).toEqual({
        isValid: false,
        errors: { [path]: message },
      });
    }
  );
});

describe('validateCreateListing', () => {
  it('requires the main fields', () => {
    expect(validateCreateListing({}).errors).toEqual({
      type: 'Property type is required',
      price: 'Required',
      city: 'Required',
      country: 'Required',
      title: 'Required',
    });
  });

  it('rejects empty coordinates', () => {
    const data = { ...listing, latitude: null, longitude: null };

    expect(validateCreateListing(data).errors).toEqual({
      latitude: 'Expected number, received null',
      longitude: 'Expected number, received null',
    });
  });

  it.each(crossFieldRules)('checks %s for %j', (path, change, message) => {
    expect(validateCreateListing({ ...listing, ...change }).errors).toEqual({
      [path]: message,
    });
  });
});

describe('validateUpdateListing', () => {
  it.each([{}, { price: 1200 }, { latitude: null, longitude: null }])(
    'accepts a partial change: %j',
    (data) => {
      expect(validateUpdateListing(data).isValid).toBe(true);
    }
  );

  it.each(crossFieldRules)('skips the %s rule for %j', (_path, change) => {
    expect(validateUpdateListing({ ...listing, ...change }).isValid).toBe(true);
  });
});

describe('validateField', () => {
  it.each(invalidValues)(
    'rejects invalid %s (case %#)',
    (field, value, error) => {
      expect(validateField(field, value)).toEqual({ isValid: false, error });
    }
  );

  it('accepts the highest price allowed by the API', () => {
    expect(validateField('price', 99999999.99).isValid).toBe(true);
  });

  it('accepts a valid value', () => {
    expect(validateField('yearBuilt', nextYear)).toEqual({
      isValid: true,
      error: null,
    });
  });
});

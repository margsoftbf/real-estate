import { z } from 'zod';
import { PropertyType } from '@/types/properties/public-types';

const MAX_PRICE = 99_999_999.99;
const PLACE_NAME_PATTERN = /^[\p{L}\s\-'.]+$/u;

export const fieldValidationSchemas = {
  title: z
    .string()
    .min(1, 'Title is required')
    .min(10, 'Title must be at least 10 characters')
    .max(200, 'Title is too long'),

  price: z
    .number()
    .min(1, 'Price must be greater than 0')
    .max(MAX_PRICE, 'Price is too high'),

  city: z
    .string()
    .min(1, 'City is required')
    .max(100, 'City name is too long')
    .regex(PLACE_NAME_PATTERN, 'City name contains invalid characters'),

  country: z
    .string()
    .min(1, 'Country is required')
    .max(100, 'Country name is too long')
    .regex(PLACE_NAME_PATTERN, 'Country name contains invalid characters'),

  description: z.string().max(2000, 'Description is too long'),

  photoUrl: z.string().url('Invalid photo URL'),

  bedrooms: z.number().min(0, 'Bedrooms must be 0 or greater'),
  bathrooms: z.number().min(0, 'Bathrooms must be 0 or greater'),
  area: z.number().min(0, 'Area must be 0 or greater'),
  parkingSpaces: z.number().min(0, 'Parking spaces must be 0 or greater'),
  yearBuilt: z
    .number()
    .min(1800, 'Year built must be after 1800')
    .max(new Date().getFullYear() + 1, 'Year built cannot be in the future'),
};

const propertyFeaturesSchema = z
  .object({
    bedrooms: fieldValidationSchemas.bedrooms,
    bathrooms: fieldValidationSchemas.bathrooms,
    area: fieldValidationSchemas.area,
    parkingSpaces: fieldValidationSchemas.parkingSpaces,
    dateAvailable: z.string(),
    homeType: z.enum(['house', 'condo', 'apartment', 'townhouse', 'studio']),
    laundry: z.enum(['in-unit', 'shared', 'none']),
    heating: z.enum(['central', 'electric', 'gas', 'oil', 'none']),
    yearBuilt: fieldValidationSchemas.yearBuilt,
    furnished: z.boolean(),
    petsAllowed: z.boolean(),
    smokingAllowed: z.boolean(),
    balcony: z.boolean(),
    garden: z.boolean(),
    garage: z.boolean(),
    elevator: z.boolean(),
    airConditioning: z.boolean(),
    dishwasher: z.boolean(),
    washerDryer: z.boolean(),
    internet: z.boolean(),
    cable: z.boolean(),
  })
  .partial();

const listingSchema = z.object({
  type: z.nativeEnum(PropertyType, {
    required_error: 'Property type is required',
  }),
  price: fieldValidationSchemas.price,
  city: fieldValidationSchemas.city,
  country: fieldValidationSchemas.country,
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90')
    .optional(),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180')
    .optional(),
  title: fieldValidationSchemas.title,
  description: fieldValidationSchemas.description.optional(),
  photos: z
    .array(fieldValidationSchemas.photoUrl)
    .max(30, 'Maximum 30 photos allowed')
    .optional(),
  features: propertyFeaturesSchema.optional(),
  isPopular: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const createListingSchema = listingSchema
  .refine(
    (data) => {
      if (data.type === PropertyType.RENT && data.price > 50000) {
        return false;
      }
      if (data.type === PropertyType.SELL && data.price < 1000) {
        return false;
      }
      return true;
    },
    {
      message: 'Price seems unrealistic for the property type',
      path: ['price'],
    }
  )
  .refine(
    (data) => {
      if (
        data.features?.bedrooms &&
        data.features.bedrooms > 0 &&
        (!data.features.bathrooms || data.features.bathrooms === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: 'Properties with bedrooms should have at least one bathroom',
      path: ['features', 'bathrooms'],
    }
  );

const updateListingSchema = listingSchema.partial().extend({
  latitude: listingSchema.shape.latitude.nullable(),
  longitude: listingSchema.shape.longitude.nullable(),
});

export const validateField = (
  fieldName: keyof typeof fieldValidationSchemas,
  value: string | number
) => {
  const result = fieldValidationSchemas[fieldName].safeParse(value);

  return {
    isValid: result.success,
    error: result.success ? null : result.error.errors[0].message,
  };
};

const validateListing = (
  schema: z.ZodTypeAny,
  data: unknown
): { isValid: boolean; errors: Record<string, string> } => {
  const result = schema.safeParse(data);

  if (result.success) {
    return { isValid: true, errors: {} };
  }

  return {
    isValid: false,
    errors: Object.fromEntries(
      result.error.errors.map(({ path, message }) => [path.join('.'), message])
    ),
  };
};

export const validateCreateListing = (data: unknown) =>
  validateListing(createListingSchema, data);

export const validateUpdateListing = (data: unknown) =>
  validateListing(updateListingSchema, data);

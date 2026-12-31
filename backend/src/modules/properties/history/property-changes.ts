import { isDeepStrictEqual } from 'node:util';
import { PropertyChanges } from '../entities/property-event.entity';
import { Property } from '../entities/property.entity';

const DECIMAL_FIELDS = new Set(['price', 'latitude', 'longitude']);

// PostgreSQL returns decimals as strings.
const normalize = (field: string, value: unknown): unknown =>
  DECIMAL_FIELDS.has(field) && value != null ? Number(value) : (value ?? null);

export const findPropertyChanges = (
  property: Property,
  update: Partial<Property>,
): PropertyChanges =>
  Object.fromEntries(
    Object.entries(update)
      .filter(([, value]) => value !== undefined)
      .map(([field, value]) => ({
        field,
        from: normalize(field, property[field as keyof Property]),
        to: normalize(field, value),
      }))
      .filter(({ from, to }) => !isDeepStrictEqual(from, to))
      .map(({ field, from, to }) => [field, { from, to }]),
  );

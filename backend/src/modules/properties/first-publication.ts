import { Property } from './entities/property.entity';

/** Date to save when a listing becomes visible for the first time. */
export const findFirstPublication = (
  publishedAt: Date | null,
  isActive?: boolean,
): Partial<Pick<Property, 'publishedAt'>> =>
  isActive && !publishedAt ? { publishedAt: new Date() } : {};

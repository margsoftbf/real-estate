import { PropertyType } from '@/types/properties/public-types';
import { UserRole } from '@/types/types';
import { toFieldLabel } from '@/utils/fieldLabel';
import { formatPrice } from '@/utils/formatPrice';

export type PropertyEventType =
  | 'created'
  | 'updated'
  | 'removed'
  | 'blocked'
  | 'unblocked';

export interface PropertyChange {
  from: unknown;
  to: unknown;
}

export interface PropertyEventDto {
  id: string;
  type: PropertyEventType;
  changes: Record<string, PropertyChange>;
  actorRole: UserRole | null;
  createdAt: string;
}

const FIELD_LABELS = new Map([
  ['isActive', 'Published'],
  ['isPopular', 'Popular'],
  ['blockReason', 'Block reason'],
]);

const LONG_FIELDS = ['description', 'photos', 'features'];

const TYPE_LABELS = new Map<unknown, string>([
  [PropertyType.RENT, 'for rent'],
  [PropertyType.SELL, 'for sale'],
]);

const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === '';

const formatValue = (field: string, value: unknown): string => {
  if (field === 'price') {
    return formatPrice(Number(value));
  }

  if (field === 'type') {
    return TYPE_LABELS.get(value) ?? String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'yes' : 'no';
  }

  return typeof value === 'string' ? `"${value}"` : String(value);
};

export const describeChange = (
  field: string,
  { from, to }: PropertyChange
): string => {
  const label = FIELD_LABELS.get(field) ?? toFieldLabel(field);

  if (LONG_FIELDS.includes(field)) {
    return `${label} changed`;
  }

  if (isEmpty(from)) {
    return `${label} set to ${formatValue(field, to)}`;
  }

  if (isEmpty(to)) {
    return `${label} removed, was ${formatValue(field, from)}`;
  }

  return `${label} changed from ${formatValue(field, from)} to ${formatValue(field, to)}`;
};

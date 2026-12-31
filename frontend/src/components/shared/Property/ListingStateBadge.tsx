import { AvailabilityStatus } from '@/lib/properties/for-landlord/api';
import { PropertyType } from '@/types/properties';

interface ListingState {
  type: PropertyType;
  isActive: boolean;
  availabilityStatus: AvailabilityStatus;
  blockReason: string | null;
}

const getBadge = ({
  type,
  isActive,
  availabilityStatus,
  blockReason,
}: ListingState) => {
  if (blockReason) {
    return { label: 'Blocked', color: 'bg-red-100 text-red-800' };
  }

  if (availabilityStatus === 'rented') {
    return {
      label: type === PropertyType.SELL ? 'Sold' : 'Rented',
      color: 'bg-amber-100 text-amber-800',
    };
  }

  if (isActive) {
    return { label: 'Active', color: 'bg-green-100 text-green-800' };
  }

  return { label: 'Hidden', color: 'bg-gray-100 text-gray-700' };
};

interface ListingStateBadgeProps {
  listing: ListingState;
}

const ListingStateBadge = ({ listing }: ListingStateBadgeProps) => {
  const { label, color } = getBadge(listing);

  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${color}`}
    >
      {label}
    </span>
  );
};

export default ListingStateBadge;

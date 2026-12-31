import { QueryKey, useQuery } from '@tanstack/react-query';
import ErrorState from '@/components/shared/ErrorState';
import { ButtonLoading } from '@/components/ui/Loading';
import {
  describeChange,
  PropertyEventDto,
  PropertyEventType,
} from '@/lib/properties/history';
import { UserRole } from '@/types/types';
import { formatDate } from '@/utils/formatDate';

const EVENT_LABELS: Record<PropertyEventType, string> = {
  created: 'Listing created',
  updated: 'Listing updated',
  removed: 'Listing removed',
  blocked: 'Listing blocked',
  unblocked: 'Listing unblocked',
};

const getActorLabel = (role: UserRole | null): string => {
  if (!role) {
    return 'deleted account';
  }

  return role === UserRole.ADMIN ? 'administrator' : 'owner';
};

interface PropertyHistoryProps {
  queryKey: QueryKey;
  loadHistory: () => Promise<PropertyEventDto[]>;
}

const PropertyHistory = ({ queryKey, loadHistory }: PropertyHistoryProps) => {
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({ queryKey, queryFn: loadHistory });

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading history">
        <ButtonLoading />
      </div>
    );
  }

  if (isError) {
    return <ErrorState error="Failed to load the history." onRetry={refetch} />;
  }

  if (events.length === 0) {
    return <p className="text-sm text-gray-600">No changes recorded yet.</p>;
  }

  return (
    <ol className="space-y-4">
      {events.map(({ id, type, changes, actorRole, createdAt }) => (
        <li key={id} className="border-l-2 border-purple-300 pl-4">
          <p className="font-medium text-gray-900">{EVENT_LABELS[type]}</p>
          <p className="text-xs text-gray-500">
            <time dateTime={createdAt}>{formatDate(new Date(createdAt))}</time>,{' '}
            {getActorLabel(actorRole)}
          </p>
          <ul className="mt-1 text-sm text-gray-700">
            {Object.entries(changes).map(([field, change]) => (
              <li key={field} className="break-words">
                {describeChange(field, change)}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
};

export default PropertyHistory;

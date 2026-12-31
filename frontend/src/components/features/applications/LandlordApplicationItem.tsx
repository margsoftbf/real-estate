import ListingTitle from '@/components/shared/Property/ListingTitle';
import Button from '@/components/ui/Button/Button';
import { ApplicationDecision } from '@/hooks/applications/useLandlordApplications';
import {
  ApplicationStatus,
  LandlordApplicationDto,
} from '@/lib/applications/types';
import { PropertyType } from '@/types/properties';
import { formatShortDate } from '@/utils/formatDate';
import { buildMailtoHref } from '@/utils/mailto';
import ApplicationStatusBadge from './ApplicationStatusBadge';

interface LandlordApplicationItemProps {
  application: LandlordApplicationDto;
  isDisabled: boolean;
  onDecide: (decision: ApplicationDecision) => void;
}

const LandlordApplicationItem = ({
  application,
  isDisabled,
  onDecide,
}: LandlordApplicationItemProps) => {
  const { property, applicantEmail, applicantPhone } = application;

  return (
    <li className="p-4 md:p-6 flex flex-col md:flex-row md:justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-3">
          <h2 className="font-semibold text-gray-900">
            {application.applicantName ?? 'Unknown applicant'}
          </h2>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <ListingTitle listing={property} className="text-sm">
          {property.title ?? 'Untitled Property'}, {property.city}
        </ListingTitle>
        <div className="flex flex-wrap gap-x-4 text-sm text-gray-600">
          {applicantEmail && (
            <a
              href={buildMailtoHref(applicantEmail)}
              className="hover:underline"
            >
              {applicantEmail}
            </a>
          )}
          {applicantPhone && (
            <a href={`tel:${applicantPhone}`} className="hover:underline">
              {applicantPhone}
            </a>
          )}
        </div>
        {application.message && (
          <p className="text-sm text-gray-700 whitespace-pre-line break-words">
            {application.message}
          </p>
        )}
        <p className="text-xs text-gray-500">
          Sent {formatShortDate(application.createdAt)}
          {application.preferredMoveInDate &&
            `, move-in ${formatShortDate(application.preferredMoveInDate)}`}
        </p>
      </div>

      {application.status === ApplicationStatus.PENDING && (
        <div className="flex gap-2 md:self-center flex-shrink-0">
          <Button
            size="sm"
            disabled={isDisabled}
            onClick={() => onDecide(ApplicationStatus.ACCEPTED)}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isDisabled}
            onClick={() => onDecide(ApplicationStatus.REJECTED)}
          >
            Reject
          </Button>
        </div>
      )}

      {application.isCurrentRenter && (
        <Button
          size="sm"
          variant="outline"
          className="self-start md:self-center flex-shrink-0"
          disabled={isDisabled}
          onClick={() => onDecide('end-rental')}
        >
          {property.type === PropertyType.SELL ? 'Cancel sale' : 'End rental'}
        </Button>
      )}
    </li>
  );
};

export default LandlordApplicationItem;

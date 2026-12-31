import ListingTitle from '@/components/shared/Property/ListingTitle';
import { InquiryStatus, LandlordInquiryDto } from '@/lib/inquiries/types';
import { formatShortDate } from '@/utils/formatDate';
import { buildMailtoHref } from '@/utils/mailto';

const STATUS_LABELS: Record<InquiryStatus, string> = {
  [InquiryStatus.NEW]: 'New',
  [InquiryStatus.ANSWERED]: 'Answered',
  [InquiryStatus.CLOSED]: 'Closed',
};

const STATUSES = Object.values(InquiryStatus);

interface LandlordInquiryItemProps {
  inquiry: LandlordInquiryDto;
  status: InquiryStatus;
  isDisabled: boolean;
  onStatusChange: (status: InquiryStatus) => void;
}

const LandlordInquiryItem = ({
  inquiry,
  status,
  isDisabled,
  onStatusChange,
}: LandlordInquiryItemProps) => {
  const { property, senderName, senderEmail } = inquiry;
  const propertyTitle = property.title ?? 'Untitled Property';

  const handleStatusChange = (value: string) => {
    const nextStatus = STATUSES.find((candidate) => candidate === value);

    if (nextStatus) {
      onStatusChange(nextStatus);
    }
  };

  return (
    <li className="p-4 md:p-6 flex flex-col md:flex-row md:justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <h2 className="font-semibold text-gray-900 break-words">
          {senderName}
        </h2>
        <p className="text-sm text-gray-600 break-all">{senderEmail}</p>
        <ListingTitle listing={property} className="text-sm">
          {propertyTitle}, {property.city}
        </ListingTitle>
        <p className="text-sm text-gray-700 whitespace-pre-line break-words">
          {inquiry.message}
        </p>
        <p className="text-xs text-gray-500">
          Sent {formatShortDate(inquiry.createdAt)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 md:self-center flex-shrink-0">
        <a
          href={buildMailtoHref(senderEmail, `Re: ${propertyTitle}`)}
          aria-label={`Reply by email to ${senderName}`}
          className="px-4 py-2 rounded-md border border-purple-300 text-sm font-bold text-primary-violet-dark hover:bg-purple-50"
        >
          Reply by email
        </a>
        <select
          aria-label={`Status of the message from ${senderName}`}
          value={status}
          disabled={isDisabled}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="rounded-md border border-purple-300 bg-white py-2 pl-3 pr-8 text-sm font-medium text-primary-black focus:outline-none focus:ring-1 focus:ring-primary-violet disabled:opacity-50"
        >
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
};

export default LandlordInquiryItem;

import { ApplicationStatus } from '@/lib/applications/types';

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  [ApplicationStatus.PENDING]: 'bg-yellow-100 text-yellow-800',
  [ApplicationStatus.ACCEPTED]: 'bg-green-100 text-green-800',
  [ApplicationStatus.REJECTED]: 'bg-red-100 text-red-800',
  [ApplicationStatus.WITHDRAWN]: 'bg-gray-100 text-gray-700',
};

interface ApplicationStatusBadgeProps {
  status: ApplicationStatus;
}

const ApplicationStatusBadge = ({ status }: ApplicationStatusBadgeProps) => (
  <span
    className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[status]}`}
  >
    {status}
  </span>
);

export default ApplicationStatusBadge;

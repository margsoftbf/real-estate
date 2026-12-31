import { EmailContent } from '../emails/email-sender';
import { Application, ApplicationStatus } from './entities/application.entity';

const listingName = ({ property }: Application): string =>
  property.title ?? 'a listing';

const DECISIONS: Partial<Record<ApplicationStatus, string>> = {
  [ApplicationStatus.ACCEPTED]: 'accepted',
  [ApplicationStatus.REJECTED]: 'rejected',
};

export const buildReceivedEmail = (
  application: Application,
  recipient: string,
): EmailContent => ({
  recipient,
  subject: `New application for ${listingName(application)}`,
  text: [
    `${application.applicantName} (${application.applicantEmail}) applied for ${listingName(application)}.`,
    application.message,
  ]
    .filter(Boolean)
    .join('\n\n'),
});

export const buildDecisionEmail = (
  application: Application,
): EmailContent | null => {
  const decision = DECISIONS[application.status];

  if (!decision || !application.applicantEmail) {
    return null;
  }

  // An address typed by a visitor may belong to someone else, so it gets no
  // text written by users.
  const listing = application.applicant
    ? listingName(application)
    : 'a listing';

  return {
    recipient: application.applicantEmail,
    subject: `Your application was ${decision}`,
    text: `The owner ${decision} your application for ${listing}.`,
  };
};

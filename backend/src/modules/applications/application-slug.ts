import { generateRandomString, slugify } from '../../utils/utils';

export const buildApplicationSlug = (
  applicantName: string,
  propertySlug: string,
): string =>
  `${slugify(applicantName) || 'applicant'}-${propertySlug}-${generateRandomString(6)}`;

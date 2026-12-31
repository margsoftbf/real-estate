// An address may contain "?" or "&", which would add extra fields to the email.
export const buildMailtoHref = (email: string, subject?: string) => {
  const recipient = encodeURIComponent(email).replace('%40', '@');

  if (!subject) return `mailto:${recipient}`;

  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}`;
};

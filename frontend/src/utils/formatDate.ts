export const formatDate = (date: Date | null) => {
  if (!date) return 'Never';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// A fixed locale and time zone keep the server and browser output identical.
export const formatShortDate = (date: Date | string): string =>
  new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC' });

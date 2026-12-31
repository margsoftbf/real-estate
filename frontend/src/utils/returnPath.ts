const DEFAULT_PATH = '/dashboard';
const PLACEHOLDER_ORIGIN = 'http://internal.invalid';

export const getSafeReturnPath = (
  returnTo: string | string[] | undefined
): string => {
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/')) {
    return DEFAULT_PATH;
  }

  if (!URL.canParse(returnTo, PLACEHOLDER_ORIGIN)) {
    return DEFAULT_PATH;
  }

  const url = new URL(returnTo, PLACEHOLDER_ORIGIN);

  if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith('//')) {
    return DEFAULT_PATH;
  }

  return `${url.pathname}${url.search}${url.hash}`;
};

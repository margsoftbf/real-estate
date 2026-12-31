const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const API_BASE_URL =
  typeof window === 'undefined'
    ? process.env.API_INTERNAL_URL || PUBLIC_API_URL
    : PUBLIC_API_URL;

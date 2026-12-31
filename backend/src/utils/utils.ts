const RANDOM_STRING_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export const generateRandomString = (length: number = 7): string =>
  Array.from({ length }, () =>
    RANDOM_STRING_CHARACTERS.charAt(
      Math.floor(Math.random() * RANDOM_STRING_CHARACTERS.length),
    ),
  ).join('');

const MAX_SLUG_TEXT_LENGTH = 50;

export const slugify = (text: string): string =>
  text
    .slice(0, MAX_SLUG_TEXT_LENGTH)
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .replaceAll('ł', 'l')
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

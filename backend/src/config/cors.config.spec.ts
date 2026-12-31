import { isOriginAllowed } from './cors.config';

describe('isOriginAllowed', () => {
  it.each([
    undefined,
    'http://localhost:3000',
    'https://real-estate.marcingarski.com',
    'https://real-estate-preview.vercel.app',
  ])('allows %p', (origin) => {
    expect(isOriginAllowed(origin)).toBe(true);
  });

  it.each([
    'https://vercel.app.attacker.com',
    'https://localhost.attacker.com',
    'https://attacker.com/?localhost',
    'null',
  ])('rejects %p', (origin) => {
    expect(isOriginAllowed(origin)).toBe(false);
  });
});

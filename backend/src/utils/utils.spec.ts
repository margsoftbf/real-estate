import { generateRandomString, slugify } from './utils';

describe('slugify', () => {
  it.each([
    ['Sunny Loft & Studio #42', 'sunny-loft-studio-42'],
    ['  Łódź, Śródmieście!  ', 'lodz-srodmiescie'],
    ['???', ''],
    ['', ''],
  ])('turns %p into %p', (text, slug) => {
    expect(slugify(text)).toBe(slug);
  });

  it('limits the length of a long text', () => {
    expect(slugify('a'.repeat(200))).toHaveLength(50);
  });
});

describe('generateRandomString', () => {
  it('returns the requested number of uppercase letters and digits', () => {
    expect(generateRandomString(12)).toMatch(/^[A-Z0-9]{12}$/);
  });
});

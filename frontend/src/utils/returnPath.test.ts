import { describe, expect, it } from 'vitest';
import { getSafeReturnPath } from './returnPath';

describe('getSafeReturnPath', () => {
  it('keeps an internal path with its query and hash', () => {
    expect(getSafeReturnPath('/rent?page=2#list')).toBe('/rent?page=2#list');
  });

  it.each([
    undefined,
    '',
    ['/rent', '/buy'],
    'rent',
    'https://evil.example',
    'javascript:alert(1)',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/..//evil.example',
    '//',
  ])('falls back to the dashboard for %j', (returnTo) => {
    expect(getSafeReturnPath(returnTo)).toBe('/dashboard');
  });
});

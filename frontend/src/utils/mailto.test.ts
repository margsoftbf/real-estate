import { describe, expect, it } from 'vitest';
import { buildMailtoHref } from './mailto';

describe('buildMailtoHref', () => {
  it.each([
    ['anna@example.com', undefined, 'mailto:anna@example.com'],
    ['a?bcc=b@example.com', undefined, 'mailto:a%3Fbcc%3Db@example.com'],
    [
      'anna@example.com',
      'Re: Flat & garden',
      'mailto:anna@example.com?subject=Re%3A%20Flat%20%26%20garden',
    ],
  ])('links to %s with the subject %s', (email, subject, href) => {
    expect(buildMailtoHref(email, subject)).toBe(href);
  });
});

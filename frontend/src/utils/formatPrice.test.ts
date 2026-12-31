import { describe, expect, it } from 'vitest';
import { formatPrice } from './formatPrice';

describe('formatPrice', () => {
  it.each([
    [500000, '$500,000'],
    ['2100.00', '$2,100'],
    [0, '$0'],
  ])('formats %j as %s', (price, expected) => {
    expect(formatPrice(price)).toBe(expected);
  });
});

import { describe, expect, it } from 'vitest';
import { pluralize } from './pluralize';

describe('pluralize', () => {
  it.each([
    [0, '0 beds'],
    [1, '1 bed'],
    [2, '2 beds'],
    [1.5, '1.5 beds'],
  ])('formats %d', (count, text) => {
    expect(pluralize(count, 'bed')).toBe(text);
  });
});

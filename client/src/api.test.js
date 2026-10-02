import { describe, test, expect } from 'vitest';
import { formatPrice } from './api';

describe('formatPrice', () => {
  test('formats cents as dollars', () => {
    expect(formatPrice(899)).toBe('$8.99');
    expect(formatPrice(1000)).toBe('$10.00');
    expect(formatPrice(0)).toBe('$0.00');
  });
});

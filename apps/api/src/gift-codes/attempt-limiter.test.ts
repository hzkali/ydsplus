import { describe, expect, it } from 'vitest';
import { FailedAttemptLimiter } from './attempt-limiter.js';

describe('FailedAttemptLimiter', () => {
  it('saatte 5 hatalı denemeden sonra engeller, bir saat sonra açar', () => {
    const l = new FailedAttemptLimiter();
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) l.recordFailure('u1', t0 + i);
    expect(l.isBlocked('u1', t0 + 10)).toBe(false);
    l.recordFailure('u1', t0 + 5);
    expect(l.isBlocked('u1', t0 + 10)).toBe(true);
    expect(l.isBlocked('u2', t0 + 10)).toBe(false);
    expect(l.isBlocked('u1', t0 + 60 * 60 * 1000 + 6)).toBe(false);
  });
});

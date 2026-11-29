import { describe, expect, it } from 'vitest';
import { formatTimestamp } from './formatTimestamp';

describe('source timestamp presentation', () => {
  it('preserves sample calendar dates and explicitly labels instant timestamps in UTC', () => {
    expect(formatTimestamp('2026-11-03')).toBe('2026-11-03');
    expect(formatTimestamp('2026-11-28T23:58:00-04:00')).toBe('Nov 29, 2026, 3:58 AM UTC');
  });
  it('handles missing and invalid dates without displaying a normalized impossible date', () => {
    expect(formatTimestamp(null)).toBe('Not available');
    expect(formatTimestamp('invalid')).toBe('Timestamp unavailable');
    expect(formatTimestamp('2026-02-30')).toBe('Timestamp unavailable');
  });
});

import { describe, it, expect } from 'vitest';
import { cn, truncate, initials, formatDate } from '@/lib/utils';

describe('cn', () => {
  it('merges class names and resolves Tailwind conflicts', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-sm', undefined, false, 'font-bold')).toBe('text-sm font-bold');
  });
});

describe('truncate', () => {
  it('leaves short strings untouched', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('truncates long strings and appends an ellipsis', () => {
    const result = truncate('this is a fairly long sentence', 10);
    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBeLessThanOrEqual(11);
  });
});

describe('initials', () => {
  it('returns the first letters of the first two words', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
  });

  it('handles a single name', () => {
    expect(initials('Cher')).toBe('C');
  });

  it('falls back to "?" for missing names', () => {
    expect(initials(null)).toBe('?');
    expect(initials(undefined)).toBe('?');
    expect(initials('')).toBe('?');
  });
});

describe('formatDate', () => {
  it('formats an ISO date string into a readable form', () => {
    const formatted = formatDate('2026-03-15T10:00:00.000Z');
    expect(formatted).toMatch(/Mar/);
    expect(formatted).toMatch(/2026/);
  });
});

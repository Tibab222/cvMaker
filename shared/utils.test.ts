import { describe, expect, it } from 'vitest';
import { buildCustomKey, buildScoreKey, parseDbDate, parseSalary } from './utils';

describe('parseDbDate', () => {
  it('reads an unzoned SQLite timestamp as UTC', () => {
    expect(parseDbDate('2026-11-16 09:30:00')?.toISOString()).toBe('2026-11-16T09:30:00.000Z');
  });

  it('respects an explicit ISO offset', () => {
    expect(parseDbDate('2026-11-16T09:30:00+02:00')?.toISOString()).toBe('2026-11-16T07:30:00.000Z');
  });

  it.each([null, '', 'nope'])('returns null for %j', (value) => {
    expect(parseDbDate(value)).toBeNull();
  });
});

describe('parseSalary', () => {
  it('parses form input and rounds numeric salaries', () => {
    expect(parseSalary('55000')).toBe(55000);
    expect(parseSalary(55000.6)).toBe(55001);
    expect(parseSalary('0')).toBe(0);
  });

  it.each([' ', -1, 'abc', null, undefined])('returns null for %j', (value) => {
    expect(parseSalary(value)).toBeNull();
  });
});

describe('entity keys', () => {
  it('includes the field in custom keys and only the entity and id in score keys', () => {
    expect(buildCustomKey('experience', 'e1', 'title')).toBe('experience:e1:title');
    expect(buildScoreKey('bullet', 'b2')).toBe('bullet:b2');
  });
});

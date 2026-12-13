import { describe, expect, it } from 'vitest';
import type { Project } from './projects.interface';
import {
  buildProjectDate,
  formatProjectPeriod,
  parseProjectDate,
  unlinkProjectsFromExperience,
} from './projectDates';

const project = (overrides: Partial<Project> = {}): Project => ({
  id: 'project-1',
  title: 'Sample project',
  bullets: [],
  ...overrides,
});

describe('parseProjectDate', () => {
  it('ignores surrounding spaces and reads a month-precision date', () => {
    expect(parseProjectDate(' 2023-03 ')).toEqual({ year: 2023, month: 3 });
  });

  it('reads a year-only date', () => {
    expect(parseProjectDate('2023')).toEqual({ year: 2023, month: undefined });
  });

  it.each(['2023-13', '23', '', null, undefined])('returns null for %j', (value) => {
    expect(parseProjectDate(value)).toBeNull();
  });
});

describe('buildProjectDate', () => {
  it('pads a month to two digits', () => {
    expect(buildProjectDate(2023, 3)).toBe('2023-03');
  });

  it('keeps a year-only date as the year', () => {
    expect(buildProjectDate('2023')).toBe('2023');
  });

  it('rejects a year that is not four digits', () => {
    expect(buildProjectDate('23')).toBeUndefined();
  });
});

describe('formatProjectPeriod', () => {
  it('formats a month-precision start and a year-only end', () => {
    expect(
      formatProjectPeriod({ startDate: '2022-03', endDate: '2023' }, 'en-US', 'Present'),
    ).toBe('Mar 2022 — 2023');
  });

  it('formats an ongoing project in French without a dot after the month', () => {
    expect(
      formatProjectPeriod({ startDate: '2022-01', endDate: 'Present' }, 'fr-FR', 'Présent'),
    ).toBe('janv 2022 — Présent');
  });

  it('shows one date when the start and the end are the same', () => {
    expect(
      formatProjectPeriod({ startDate: '2023', endDate: '2023' }, 'en-US', 'Present'),
    ).toBe('2023');
  });

  it('shows nothing for an ongoing project with no start', () => {
    expect(formatProjectPeriod({ endDate: 'Present' }, 'en-US', 'Present')).toBe('');
  });
});

describe('unlinkProjectsFromExperience', () => {
  it('removes only the links to the deleted experience', () => {
    const linked = project({ id: 'linked', relatedExperienceId: 'experience-1' });
    const other = project({ id: 'other', relatedExperienceId: 'experience-2' });
    const unlinked = project({ id: 'unlinked' });

    const result = unlinkProjectsFromExperience([linked, other, unlinked], 'experience-1');

    expect(result[0]).not.toHaveProperty('relatedExperienceId');
    expect(result[1]).toEqual(other);
    expect(result[2]).toEqual(unlinked);
  });

  it('leaves the original project untouched', () => {
    const linked = project({ relatedExperienceId: 'experience-1' });

    unlinkProjectsFromExperience([linked], 'experience-1');

    expect(linked.relatedExperienceId).toBe('experience-1');
  });
});

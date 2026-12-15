import { describe, expect, it } from 'vitest';
import { canonicalUrl, channelFor, newTrail, recordOffer, resolveOffer, type OfferSnapshot } from '../../src/core/offerTrail';

const NOW = Date.UTC(2026, 11, 15, 12);
const MINUTE = 60 * 1000;

function offer(overrides: Partial<OfferSnapshot> = {}): OfferSnapshot {
  return {
    title: 'Full-Stack Developer',
    company: 'Northstar Labs',
    url: 'https://www.linkedin.com/jobs/view/4012345678/',
    mandate: 'Build the scheduling platform.',
    salary: '',
    strength: 'strong',
    seenAt: NOW - 5 * MINUTE,
    ...overrides,
  };
}

describe('canonicalUrl', () => {
  it('gives the same key to a LinkedIn posting whatever the link', () => {
    expect(canonicalUrl('https://www.linkedin.com/jobs/view/4012345678/?trk=public_jobs')).toBe('linkedin:4012345678');
    expect(canonicalUrl('https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=react')).toBe('linkedin:4012345678');
  });

  it('keeps the job id and drops the tracking parameters', () => {
    expect(canonicalUrl('https://boards.greenhouse.io/acme/jobs/42?gh_jid=42&utm_source=linkedin')).toBe('boards.greenhouse.io/acme/jobs/42?gh_jid=42');
  });

  it('returns an empty key for an invalid link', () => {
    expect(canonicalUrl('not a url')).toBe('');
  });
});

describe('channelFor', () => {
  it('names the board where the offer was found', () => {
    expect(channelFor('https://www.linkedin.com/jobs/view/4012345678/', 'https://acme.wd3.myworkdayjobs.com/apply')).toBe('LINKEDIN');
    expect(channelFor('https://ca.indeed.com/viewjob?jk=abc123', '')).toBe('INDEED');
    expect(channelFor('https://www.welcometothejungle.com/fr/companies/acme/jobs/dev', '')).toBe('JOB_BOARD');
  });

  it('falls back to the company site, or nothing without any link', () => {
    expect(channelFor('', 'https://careers.acme.com/apply')).toBe('COMPANY_SITE');
    expect(channelFor('', '')).toBeNull();
  });
});

describe('resolveOffer', () => {
  const page = { now: NOW, pageUrl: 'https://acme.wd3.myworkdayjobs.com/apply', hints: [] };

  it('takes the offer read in the same tab', () => {
    const trail = newTrail(1, null, NOW - 30 * MINUTE);
    recordOffer(trail, offer());

    const resolution = resolveOffer({ 1: trail }, 1, page);

    expect(resolution.by).toBe('this-tab');
    expect(resolution.confidence).toBe('high');
    expect(resolution.offer?.company).toBe('Northstar Labs');
  });

  it('takes the offer the opener tab showed when the form tab opened', () => {
    const posting = newTrail(1, null, NOW - 30 * MINUTE);
    recordOffer(posting, offer({ atApply: true }));
    const form = newTrail(2, 1, NOW - MINUTE);

    const resolution = resolveOffer({ 1: posting, 2: form }, 2, page);

    expect(resolution.by).toBe('opener');
    expect(resolution.confidence).toBe('high');
    expect(resolution.offer?.title).toBe('Full-Stack Developer');
  });

  it('does not mix up two offers prepared side by side', () => {
    const first = newTrail(1, null, NOW - 30 * MINUTE);
    recordOffer(first, offer());
    const second = newTrail(2, null, NOW - 20 * MINUTE);
    recordOffer(second, offer({ title: 'Backend Engineer', company: 'Maple Commerce', url: 'https://www.linkedin.com/jobs/view/4087654321/', seenAt: NOW - MINUTE }));
    const trails = { 1: first, 2: second };

    expect(resolveOffer(trails, 1, page).offer?.company).toBe('Northstar Labs');
    expect(resolveOffer(trails, 2, page).offer?.company).toBe('Maple Commerce');
  });

  it('lets the user pick when nothing tells which offer it is', () => {
    const resolution = resolveOffer({}, 1, page);

    expect(resolution.offer).toBeNull();
    expect(resolution.by).toBe('none');
  });
});

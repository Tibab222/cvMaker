import { describe, expect, it } from "vitest";
import { buildProfileSignals, matchesFilters, scoreJob, type FilterableJob } from "./scoring";
import type { DiscoveryFilters } from "../../../shared/discovery.types";

const NOW = new Date("2026-12-01T12:00:00Z").getTime();
const DAY = 24 * 3600 * 1000;

const job = (over: Partial<FilterableJob>): FilterableJob => ({
  title: "Frontend Developer",
  location: "Paris",
  remote: false,
  postedAt: null,
  ...over,
});

const filters = (over: Partial<DiscoveryFilters>): DiscoveryFilters => ({
  titleIncludes: [],
  titleExcludes: [],
  locations: [],
  remoteOnly: false,
  maxAgeDays: 0,
  ...over,
});

describe("matchesFilters", () => {
  it("rejects an empty title", () => {
    expect(matchesFilters(job({ title: "   " }), filters({}), NOW)).toBe(false);
  });

  it("keeps an offer only when titleIncludes mentions one of the words", () => {
    const f = filters({ titleIncludes: ["react"] });
    expect(matchesFilters(job({ title: "React Developer" }), f, NOW)).toBe(true);
    expect(matchesFilters(job({ title: "Frontend Developer" }), f, NOW)).toBe(false);
  });

  it("rejects when titleExcludes mentions one of the words", () => {
    const f = filters({ titleExcludes: ["senior"] });
    expect(matchesFilters(job({ title: "Senior Developer" }), f, NOW)).toBe(false);
    expect(matchesFilters(job({ title: "Developer" }), f, NOW)).toBe(true);
  });

  it("rejects on-site offers when remoteOnly is set", () => {
    expect(matchesFilters(job({ remote: false }), filters({ remoteOnly: true }), NOW)).toBe(false);
    expect(matchesFilters(job({ remote: true }), filters({ remoteOnly: true }), NOW)).toBe(true);
  });

  it("rejects an on-site offer elsewhere but keeps a remote one", () => {
    const f = filters({ locations: ["Berlin"] });
    expect(matchesFilters(job({ location: "Paris", remote: false }), f, NOW)).toBe(false);
    expect(matchesFilters(job({ location: "Berlin", remote: false }), f, NOW)).toBe(true);
    expect(matchesFilters(job({ location: "Paris", remote: true }), f, NOW)).toBe(true);
  });

  it("rejects offers older than maxAgeDays", () => {
    const f = filters({ maxAgeDays: 7 });
    const fresh = new Date(NOW - 3 * DAY).toISOString();
    const old = new Date(NOW - 8 * DAY).toISOString();
    expect(matchesFilters(job({ postedAt: fresh }), f, NOW)).toBe(true);
    expect(matchesFilters(job({ postedAt: old }), f, NOW)).toBe(false);
    // maxAgeDays 0 = no limit
    expect(matchesFilters(job({ postedAt: old }), filters({}), NOW)).toBe(true);
  });
});

const profile = (skills: string[], description = "") =>
  buildProfileSignals({
    skills: skills.map((name) => ({ name })),
    projects: [],
    experience: description ? [{ jobTitle: "Developer", description, startDate: "2024-01-01" }] : [],
  } as unknown as Parameters<typeof buildProfileSignals>[0]);

describe("scoreJob", () => {
  const score = (asked: string, signals: ReturnType<typeof profile>) =>
    scoreJob({ title: "Developer", description: `We use ${asked}.` }, signals, { extractKeywords: () => [asked] });

  it.each([
    ["React", "React.js"],
    ["React", "ReactJS"],
    ["React.js", "React"],
    ["React.js", "ReactJS"],
    ["ReactJS", "React"],
    ["ReactJS", "React.js"],
    ["Vue", "Vue.js"],
    ["Node", "Node.js"],
  ])("takes %s in the profile and %s in the offer for the same skill", async (skill, asked) => {
    const { matched, missing, score: points } = await score(asked, profile([skill]));
    expect(missing).toEqual([]);
    expect(matched).toHaveLength(1);
    expect(points).toBeGreaterThan((await score(asked, profile(["Cobol"]))).score);
  });

  it("does not take a word of the profile's text for a skill", async () => {
    const signals = profile(["React"], "Planned the next release with the team, one node at a time.");
    expect((await score("Next.js", signals)).missing).toEqual(["Next.js"]);
    expect((await score("Node.js", signals)).missing).toEqual(["Node.js"]);
  });

  it.each([
    ["Java", "JavaScript"],
    ["JavaScript", "Java"],
    ["Java", "js"],
    ["React", "js"],
    ["js", "React"],
  ])("keeps %s in the profile and %s in the offer apart", async (skill, asked) => {
    expect((await score(asked, profile([skill]))).missing).toEqual([asked]);
  });
});

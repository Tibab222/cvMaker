import { describe, expect, it } from "vitest";
import { relativeDate } from "./utils";

describe("relativeDate", () => {
  const now = new Date(2026, 5, 15, 12);
  const from = (days: number) => relativeDate(new Date(2026, 5, 15 + days, 12), now);

  it("counts in days up to two weeks", () => {
    expect([from(0), from(1), from(-1), from(-13), from(13)]).toEqual(["today", "tomorrow", "yesterday", "13 days ago", "in 13 days"]);
  });

  it("then in weeks, months and years", () => {
    expect([from(-21), from(14), from(-59)]).toEqual(["3 weeks ago", "in 2 weeks", "8 weeks ago"]);
    expect([from(-60), from(91), from(-400)]).toEqual(["2 months ago", "in 3 months", "13 months ago"]);
    expect(from(-731)).toBe("2 years ago");
  });
});

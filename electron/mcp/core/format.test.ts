import { describe, expect, it } from "vitest";
import { countBy, day, lines, money, month, parts, period } from "./format";

describe("month", () => {
  it("shows 'Present' as 'now'", () => {
    expect(month("Present")).toBe("now");
  });

  it("keeps a year as it is", () => {
    expect(month("2023")).toBe("2023");
  });

  it("cuts an ISO date down to year and month", () => {
    expect(month("2023-03-15T10:00:00Z")).toBe("2023-03");
  });

  it("is empty when there is no date", () => {
    expect(month(null)).toBe("");
  });
});

describe("period", () => {
  it("is empty when neither date is set", () => {
    expect(period(null, null)).toBe("");
  });

  it("shows 'now' for a missing end date", () => {
    expect(period("2022-01", null)).toBe("2022-01 → now");
  });

  it("shows '?' for a missing start date", () => {
    expect(period(null, "2023")).toBe("? → 2023");
  });
});

describe("money", () => {
  it("is empty for 0 and for no amount", () => {
    expect(money(0)).toBe("");
    expect(money(null)).toBe("");
  });

  it("keeps amounts under 1000 as they are", () => {
    expect(money(999)).toBe("999");
  });

  it("shortens thousands to k", () => {
    expect(money(55400)).toBe("55k");
    expect(money(55500)).toBe("56k");
  });
});

describe("parts", () => {
  it("joins the non-empty parts with ' · ' and keeps 0", () => {
    expect(parts("a", null, "", 0, false, "b")).toBe("a · 0 · b");
  });
});

describe("lines", () => {
  it("joins the non-empty lines with a line break", () => {
    expect(lines("a", null, "", false, "b")).toBe("a\nb");
  });
});

describe("countBy", () => {
  it("counts items by key, most frequent first", () => {
    expect(countBy(["x", "y", "y", "z", "y", "z"], (v) => v)).toBe("y 3 · z 2 · x 1");
  });
});

describe("day", () => {
  it("keeps only the date part of an ISO timestamp", () => {
    expect(day("2026-11-16T23:30:00Z")).toBe("2026-11-16");
  });

  it("is empty when there is no date", () => {
    expect(day(null)).toBe("");
  });
});

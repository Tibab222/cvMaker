import type { Education } from "@shared/Education.interface";
import type { Experience } from "@shared/Experience.interface";
import type { Project } from "@shared/projects.interface";
import type { Skills } from "@shared/Skills.interface";
import { describe, expect, it } from "vitest";
import { buildTimeline, formatDuration, formatMonth, formatPeriod, toMonthIndex } from "./buildTimeline";

const NOW = new Date(2026, 5, 15);
const month = (year: number, monthNumber: number) => toMonthIndex(new Date(year, monthNumber - 1, 1));

const job = (overrides: Partial<Experience> = {}): Experience => ({
  id: "job",
  jobTitle: "Developer",
  company: "Acme",
  location: "Paris",
  startDate: new Date(2020, 0, 1),
  endDate: new Date(2020, 11, 1),
  ...overrides,
});

const school = (overrides: Partial<Education> = {}): Education => ({
  id: "school",
  degree: "Computer Science",
  institution: "Polytech",
  location: "Paris",
  startDate: new Date(2018, 8, 1),
  endDate: new Date(2019, 5, 1),
  ...overrides,
});

const project = (overrides: Partial<Project> = {}): Project => ({ id: "project", title: "Side project", bullets: [], ...overrides });

const skill = (name: string): Skills => ({ id: name, name });

const timeline = (sources: Partial<Parameters<typeof buildTimeline>[0]>) =>
  buildTimeline({ experience: [], education: [], projects: [], skills: [], now: NOW, ...sources });

describe("buildTimeline", () => {
  describe("events", () => {
    it("sorts dated items by start month and keeps the others in undated", () => {
      const { events, undated } = timeline({
        experience: [job({ id: "late", startDate: new Date(2022, 0, 1), endDate: new Date(2022, 5, 1) }), job({ id: "early" })],
        education: [school()],
        projects: [project({ id: "dateless" })],
      });

      expect(events.map((event) => event.key)).toEqual(["education:school", "experience:early", "experience:late"]);
      expect(undated.map((event) => event.key)).toEqual(["project:dateless"]);
    });

    it("puts education, then experience, then projects when they start on the same month", () => {
      const { events } = timeline({
        experience: [job()],
        education: [school({ startDate: new Date(2020, 0, 1), endDate: new Date(2021, 0, 1) })],
        projects: [project({ startDate: "2020-01", endDate: "2020-02" })],
      });

      expect(events.map((event) => event.kind)).toEqual(["education", "experience", "project"]);
    });

    it("counts both the first and the last month in the duration", () => {
      expect(timeline({ experience: [job()] }).events[0].durationMonths).toBe(12);
    });

    it("ends an ongoing experience on the current month", () => {
      const { events } = timeline({ experience: [job({ startDate: new Date(2026, 0, 1), endDate: "Present" })] });

      expect(events[0]).toMatchObject({ ongoing: true, end: month(2026, 6), durationMonths: 6 });
    });
  });

  describe("project dates", () => {
    it("borrows the dates of the linked experience when the project has none", () => {
      const { byKey } = timeline({ experience: [job()], projects: [project({ relatedExperienceId: "job" })] });

      expect(byKey.get("project:project")).toMatchObject({
        start: month(2020, 1),
        end: month(2020, 12),
        approximate: true,
        parentKey: "experience:job",
      });
      expect(byKey.get("experience:job")?.childKeys).toEqual(["project:project"]);
    });

    it("spreads a year-only project over the whole year", () => {
      const [event] = timeline({ projects: [project({ startDate: "2021" })] }).events;

      expect(event).toMatchObject({ start: month(2021, 1), end: month(2021, 12), yearPrecision: true, durationMonths: 12 });
      expect(formatPeriod(event)).toBe("2021");
    });

    it("includes the whole last year when a project ends on a year", () => {
      const [event] = timeline({ projects: [project({ startDate: "2021", endDate: "2022" })] }).events;

      expect(event).toMatchObject({ end: month(2022, 12), durationMonths: 24 });
      expect(formatPeriod(event)).toBe("2021 — 2022");
    });
  });

  describe("skills", () => {
    it("matches short names only with the same case", () => {
      const description = "Built React apps, go to market";
      const { events } = timeline({ experience: [job({ description })], skills: [skill("React"), skill("Go")] });

      expect(events[0].skills).toEqual(["React"]);
    });

    it("counts bullet tags as skills", () => {
      const bullets = [{ id: "bullet", text: "Shipped the first version", tags: ["Docker"] }];
      const { events } = timeline({ projects: [project({ startDate: "2021", bullets })] });

      expect(events[0].skills).toEqual(["Docker"]);
    });

    it("lists a new skill once and grows the total only when an event adds some", () => {
      const { events, growth } = timeline({
        experience: [
          job({ id: "first", description: "React" }),
          job({ id: "second", startDate: new Date(2021, 0, 1), endDate: new Date(2021, 5, 1), description: "React" }),
          job({ id: "third", startDate: new Date(2022, 0, 1), endDate: new Date(2022, 5, 1), description: "React, Docker and Python" }),
        ],
        skills: [skill("React"), skill("Docker"), skill("Python")],
      });

      expect(events.map((event) => event.newSkills)).toEqual([["React"], [], ["Docker", "Python"]]);
      expect(growth).toEqual([
        { month: month(2020, 1), total: 1, added: ["React"], eventKey: "experience:first" },
        { month: month(2022, 1), total: 3, added: ["Docker", "Python"], eventKey: "experience:third" },
      ]);
    });
  });

  describe("stats", () => {
    it("does not count overlapping jobs twice", () => {
      const { stats } = timeline({
        experience: [job(), job({ id: "overlap", startDate: new Date(2020, 6, 1), endDate: new Date(2021, 5, 1) })],
      });

      expect(stats.professionalMonths).toBe(18);
    });

    it("counts a company once whatever its case and spacing", () => {
      const { stats } = timeline({ experience: [job({ company: "Acme " }), job({ id: "again", company: "acme" })] });

      expect(stats).toMatchObject({ roles: 2, companies: 1 });
    });

    it("finds the longest role", () => {
      const { stats } = timeline({
        experience: [job(), job({ id: "long", jobTitle: "Lead", company: "Globex", startDate: new Date(2021, 0, 1), endDate: new Date(2023, 11, 1) })],
      });

      expect(stats.longestRole).toEqual({ title: "Lead", organization: "Globex", months: 36 });
    });
  });
});

describe("formatDuration", () => {
  it.each([
    [0, ""],
    [5, "5 mo"],
    [12, "1 yr"],
    [26, "2 yrs 2 mo"],
  ])("formats %i months as %j", (months, expected) => {
    expect(formatDuration(months)).toBe(expected);
  });
});

describe("formatPeriod", () => {
  it("says when an event has no date", () => {
    expect(formatPeriod(timeline({ projects: [project()] }).undated[0])).toBe("No date yet");
  });

  it("ends an ongoing event with today", () => {
    const [event] = timeline({ experience: [job({ endDate: "Present" })] }).events;

    expect(formatPeriod(event)).toBe(`${formatMonth(month(2020, 1))} — today`);
  });
});

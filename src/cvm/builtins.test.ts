import { Language } from "@shared/profile.interface";
import { DEFAULT_HEADER_INFOS } from "@shared/jobApplications.type";
import { describe, expect, it } from "vitest";
import { BUILT_IN_IDS, BUILT_IN_TEMPLATES } from "./builtins";
import { buildTemplateContext } from "./context";
import { compileCvm } from "./engine";

const files = Object.keys(import.meta.glob("../templates/*.cvm", { query: "?raw" }));

describe("built-in templates", () => {
  it("lists every file of src/templates, each with its own id", () => {
    expect(BUILT_IN_TEMPLATES).toHaveLength(files.length);
    expect(new Set(BUILT_IN_IDS).size).toBe(files.length);
  });

  it.each(BUILT_IN_TEMPLATES.map((template) => [template.meta.id, template] as const))("%s renders a full and an empty resume", (_id, template) => {
    const render = (filled: boolean) => compileCvm(template).render(buildTemplateContext({
      meta: template.meta,
      lang: "en",
      profile: { firstName: "Ada", lastName: "Lovelace", mail: "ada@example.com", language: Language.ENGLISH },
      experience: [{ id: "e1", jobTitle: "Analyst", company: "Engine Works", location: "London", startDate: new Date(2020, 0, 1), endDate: "Present", description: "Wrote the first program" }],
      projects: [{ id: "p1", title: "Notes", bullets: [{ id: "b1", text: "Explained the engine", tags: [] }] }],
      skills: [{ id: "s1", name: "Mathematics", category: "Science" }],
      education: [{ id: "d1", degree: "Tutoring", institution: "Home", location: "London", startDate: new Date(2015, 0, 1), endDate: new Date(2019, 0, 1) }],
      customTexts: {},
      summaryBullets: ["Curious"],
      includePhoto: false,
      showSummary: filled,
      selection: {
        headerInfos: DEFAULT_HEADER_INFOS,
        selectedExpIds: filled ? ["e1"] : [],
        selectedProjectIds: filled ? ["p1"] : [],
        selectedBullets: { p1: ["b1"] },
        selectedSkillsIds: filled ? ["s1"] : [],
        selectedEducationIds: filled ? ["d1"] : [],
      },
    }), "static");

    const full = render(true);
    expect(full.error).toBeUndefined();
    for (const text of ["Analyst", "Engine Works", "Wrote the first program", "Explained the engine", "Mathematics", "Tutoring", "Curious"]) {
      expect(full.html).toContain(text);
    }

    const empty = render(false);
    expect(empty.error).toBeUndefined();
    expect(empty.html).not.toMatch(/experience|projects|education|summary/i);
  });
});

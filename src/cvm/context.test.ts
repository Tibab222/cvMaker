import type { Education } from "@shared/Education.interface";
import type { Experience } from "@shared/Experience.interface";
import type { Skills } from "@shared/Skills.interface";
import type { CVSelection } from "@shared/jobApplications.type";
import { Language, type Profile } from "@shared/profile.interface";
import type { Project } from "@shared/projects.interface";
import { describe, expect, it } from "vitest";
import { buildTemplateContext, type Contact, type ContextInput, type Editable } from "./context";

type ProjectContext = Project & Editable & {
  company?: string;
  showCompany: boolean;
  allBullets: (Project["bullets"][number] & Editable)[];
  tags: string[];
};

/** The parts of the context the tests read (the function returns a plain record, as templates are untyped). */
interface TemplateContext {
  profile: Profile;
  photo?: string;
  contacts: Contact[];
  summary: string[];
  experiences: (Experience & Editable)[];
  projects: ProjectContext[];
  skills: (Skills & Editable)[];
  education: (Education & Editable)[];
  collections: Record<string, ProjectContext[]>;
  appendix?: ProjectContext[];
}

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  firstName: "Ada",
  lastName: "Lovelace",
  language: Language.ENGLISH,
  ...overrides,
});

const job = (id: string, overrides: Partial<Experience> = {}): Experience => ({
  id,
  jobTitle: "Developer",
  company: "Acme",
  location: "Paris",
  startDate: new Date(2020, 0, 1),
  ...overrides,
});

const project = (id: string, overrides: Partial<Project> = {}): Project => ({
  id,
  title: `Project ${id}`,
  bullets: [
    { id: `${id}-1`, text: "First", tags: ["React"] },
    { id: `${id}-2`, text: "Second", tags: ["Node", "React"] },
    { id: `${id}-3`, text: "Third", tags: [] },
  ],
  ...overrides,
});

const school = (id: string, overrides: Partial<Education> = {}): Education => ({
  id,
  degree: "Computer Science",
  institution: "Polytech",
  location: "Paris",
  startDate: new Date(2010, 0, 1),
  ...overrides,
});

const selection = (overrides: Partial<CVSelection> = {}): CVSelection => ({
  headerInfos: { customLinks: {} },
  selectedExpIds: [],
  selectedProjectIds: [],
  selectedBullets: {},
  selectedSkillsIds: [],
  selectedEducationIds: [],
  ...overrides,
});

const build = (overrides: Partial<ContextInput> = {}): TemplateContext =>
  buildTemplateContext({
    meta: { id: "t", name: "T", page: { size: "A4", margin: "15mm" } },
    lang: "en",
    profile: profile(),
    experience: [],
    projects: [],
    skills: [],
    education: [],
    selection: selection(),
    customTexts: {},
    summaryBullets: [],
    includePhoto: false,
    showSummary: false,
    ...overrides,
  }) as unknown as TemplateContext;

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("contacts", () => {
  const full = profile({
    github: "octocat",
    linkedin: "https://www.linkedin.com/in/ada/",
    portfolio: "https://www.me.dev/",
    phone: "+1 (514) 555-1234",
    mail: "ada@example.com",
  });

  it("keeps a fixed order and formats each contact", () => {
    const { contacts } = build({
      profile: full,
      selection: selection({ headerInfos: { github: true, linkedin: true, portfolio: true, phone: true, mail: true, customLinks: {} } }),
    });

    expect(contacts).toEqual([
      { key: "mail", label: "ada@example.com", url: "mailto:ada@example.com" },
      { key: "phone", label: "+1 (514) 555-1234", url: "tel:+15145551234" },
      { key: "portfolio", label: "me.dev", url: "https://www.me.dev/" },
      { key: "linkedin", label: "linkedin.com/in/ada", url: "https://www.linkedin.com/in/ada/" },
      { key: "github", label: "github.com/octocat", url: "https://github.com/octocat" },
    ]);
  });

  it("keeps only what the resume shows and the profile has", () => {
    const { contacts } = build({
      profile: full,
      selection: selection({ headerInfos: { mail: true, phone: false, twitter: true, customLinks: {} } }),
    });

    expect(contacts.map((contact) => contact.key)).toEqual(["mail"]);
  });

  it("adds the custom links that are switched on, with a protocol", () => {
    const { contacts } = build({
      profile: profile({
        customLinks: [
          { label: "Blog", url: "blog.example.com" },
          { label: "Talks", url: "https://talks.example.com" },
          { label: "Hidden", url: "https://hidden.example.com" },
          { label: "Unknown", url: "https://unknown.example.com" },
        ],
      }),
      selection: selection({ headerInfos: { customLinks: { Blog: true, Talks: true, Hidden: false } } }),
    });

    expect(contacts).toEqual([
      { key: "link", label: "Blog", url: "https://blog.example.com" },
      { key: "link", label: "Talks", url: "https://talks.example.com" },
    ]);
  });
});

describe("experiences", () => {
  it("follow the order they were picked in", () => {
    const { experiences } = build({
      experience: [job("e1"), job("e2"), job("e3")],
      selection: selection({ selectedExpIds: ["e3", "e1"] }),
    });

    expect(ids(experiences)).toEqual(["e3", "e1"]);
  });

  it("use the custom texts and keep the profile value in __orig", () => {
    const { experiences } = build({
      experience: [job("e1"), job("e2")],
      selection: selection({ selectedExpIds: ["e1", "e2"] }),
      customTexts: { "experience:e1:jobTitle": "Senior Dev" },
    });

    expect(experiences[0]).toMatchObject({ __type: "experience", jobTitle: "Senior Dev", company: "Acme" });
    expect(experiences[0].__orig.jobTitle).toBe("Developer");
    expect(experiences[1].jobTitle).toBe("Developer");
  });
});

describe("projects", () => {
  it("leave out a project with no picked bullet", () => {
    const { projects } = build({
      projects: [project("p1"), project("p2"), project("p3")],
      selection: selection({ selectedProjectIds: ["p3", "p2", "p1"], selectedBullets: { p1: ["p1-1"], p2: [], p3: ["p3-1"] } }),
    });

    expect(ids(projects)).toEqual(["p3", "p1"]);
  });

  it("have the picked bullets in order, all the bullets, and the tags without duplicates", () => {
    const { projects } = build({
      projects: [project("p1")],
      selection: selection({ selectedProjectIds: ["p1"], selectedBullets: { p1: ["p1-3", "p1-1"] } }),
    });

    expect(ids(projects[0].bullets)).toEqual(["p1-3", "p1-1"]);
    expect(ids(projects[0].allBullets)).toEqual(["p1-1", "p1-2", "p1-3"]);
    expect(projects[0].tags).toEqual(["React", "Node"]);
  });

  it("name the company of the linked experience unless the subtitle already does", () => {
    const { projects } = build({
      experience: [job("e1", { company: "Acme" })],
      projects: [
        project("p1", { relatedExperienceId: "e1", subtitle: "Internal tool" }),
        project("p2", { relatedExperienceId: "e1", subtitle: "Internal tool at ACME" }),
        project("p3"),
      ],
      selection: selection({
        selectedProjectIds: ["p1", "p2", "p3"],
        selectedBullets: { p1: ["p1-1"], p2: ["p2-1"], p3: ["p3-1"] },
      }),
    });

    expect(projects.map(({ company, showCompany }) => ({ company, showCompany }))).toEqual([
      { company: "Acme", showCompany: true },
      { company: "Acme", showCompany: false },
      { company: undefined, showCompany: false },
    ]);
  });
});

describe("education and skills", () => {
  it("puts the ongoing education first, then the most recent end date", () => {
    const { education } = build({
      education: [
        school("old", { endDate: new Date(2012, 5, 1) }),
        school("ongoing", { endDate: "Present" }),
        school("recent", { endDate: new Date(2018, 5, 1) }),
        school("not picked", { endDate: new Date(2020, 5, 1) }),
      ],
      selection: selection({ selectedEducationIds: ["old", "recent", "ongoing"] }),
    });

    expect(ids(education)).toEqual(["ongoing", "recent", "old"]);
  });

  it("keeps the picked skills in the profile order", () => {
    const { skills } = build({
      skills: [{ id: "s1", name: "React" }, { id: "s2", name: "Node" }, { id: "s3", name: "SQL" }],
      selection: selection({ selectedSkillsIds: ["s3", "s1"] }),
    });

    expect(ids(skills)).toEqual(["s1", "s3"]);
  });
});

describe("summary and photo", () => {
  it("has the summary only when it is shown, empty sentences included", () => {
    const summaryBullets = ["One", "", "Two"];

    expect(build({ summaryBullets, showSummary: false }).summary).toEqual([]);
    expect(build({ summaryBullets, showSummary: true }).summary).toEqual(["One", "", "Two"]);
  });

  it("has the photo only when it is included, and never in the profile", () => {
    const photo = "data:image/jpeg;base64,AAAA";
    const hidden = build({ profile: profile({ photo }), includePhoto: false });
    const shown = build({ profile: profile({ photo }), includePhoto: true });

    expect(hidden.photo).toBeUndefined();
    expect(hidden.profile.photo).toBeUndefined();
    expect(shown.photo).toBe(photo);
    expect(shown.profile.photo).toBeUndefined();
  });
});

describe("collections", () => {
  const withAppendix = (bullets?: "all" | "selected") =>
    build({
      meta: {
        id: "t",
        name: "T",
        page: { size: "A4", margin: "15mm" },
        collections: { appendix: { source: "projects", label: "A", ...(bullets && { bullets }) } },
      },
      projects: [project("p1"), project("p2")],
      selection: selection({
        selectedBullets: { p1: ["p1-2"] },
        collections: { appendix: ["p2", "unknown", "p1"] },
      }),
    });

  it("are available by name, in the picked order, with every bullet", () => {
    const context = withAppendix();

    expect(ids(context.appendix!)).toEqual(["p2", "p1"]);
    expect(context.collections.appendix).toBe(context.appendix);
    expect(ids(context.appendix![1].bullets)).toEqual(["p1-1", "p1-2", "p1-3"]);
  });

  it('have only the picked bullets with bullets: "selected"', () => {
    const { appendix } = withAppendix("selected");

    expect(appendix!.map((item) => ids(item.bullets))).toEqual([[], ["p1-2"]]);
  });
});
